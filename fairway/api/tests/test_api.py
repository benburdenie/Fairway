import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.main import app
from app.db.database import Base, get_db

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"

engine = create_async_engine(TEST_DB_URL, echo=False)
TestSession = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def override_get_db():
    async with TestSession() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    # Close pooled connections so aiosqlite's worker threads don't block exit
    await engine.dispose()


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest_asyncio.fixture
async def auth_client(client):
    await client.post("/auth/register", json={
        "username": "testuser",
        "email": "test@example.com",
        "password": "securepassword123",
    })
    resp = await client.post("/auth/login", data={
        "username": "testuser",
        "password": "securepassword123",
    })
    token = resp.json()["access_token"]
    client.headers["Authorization"] = f"Bearer {token}"
    return client


@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_register_and_login(client):
    resp = await client.post("/auth/register", json={
        "username": "ben",
        "email": "ben@example.com",
        "password": "password123",
    })
    assert resp.status_code == 201
    assert resp.json()["username"] == "ben"

    resp = await client.post("/auth/login", data={
        "username": "ben",
        "password": "password123",
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_duplicate_registration(client):
    payload = {"username": "dup", "email": "dup@example.com", "password": "password123"}
    await client.post("/auth/register", json=payload)
    resp = await client.post("/auth/register", json=payload)
    assert resp.status_code == 409


@pytest.mark.asyncio
async def test_create_round(auth_client):
    resp = await auth_client.post("/rounds/", json={
        "course_name": "Sun Peaks Golf",
        "total_score": 82,
        "played_at": "2024-08-15T10:00:00Z",
        "total_putts": 34,
        "fairways_hit": 7,
        "fairways_total": 14,
        "greens_in_regulation": 9,
        "course_rating": 71.2,
        "slope_rating": 128,
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["course_name"] == "Sun Peaks Golf"
    assert data["total_score"] == 82
    assert data["gir_percentage"] == 50.0


@pytest.mark.asyncio
async def test_list_rounds(auth_client):
    for score in [82, 79, 85]:
        await auth_client.post("/rounds/", json={
            "course_name": "Test Course",
            "total_score": score,
            "played_at": "2024-08-15T10:00:00Z",
        })
    resp = await auth_client.get("/rounds/")
    assert resp.status_code == 200
    assert len(resp.json()) == 3


@pytest.mark.asyncio
async def test_round_with_holes(auth_client):
    holes = [
        {"hole_number": i, "par": 4, "strokes": 5, "putts": 2}
        for i in range(1, 10)
    ]
    resp = await auth_client.post("/rounds/", json={
        "course_name": "Kamloops Golf",
        "total_score": 45,
        "played_at": "2024-08-20T10:00:00Z",
        "holes": holes,
    })
    assert resp.status_code == 201
    data = resp.json()
    assert len(data["holes"]) == 9
    assert data["holes"][0]["score_label"] == "Bogey"


@pytest.mark.asyncio
async def test_clubs_crud(auth_client):
    resp = await auth_client.post("/clubs/", json={
        "name": "7 Iron",
        "typical_distance_yards": 155,
        "club_type": "iron",
    })
    assert resp.status_code == 201
    club_id = resp.json()["id"]

    resp = await auth_client.get("/clubs/")
    assert len(resp.json()) == 1

    resp = await auth_client.put(f"/clubs/{club_id}", json={
        "name": "7 Iron",
        "typical_distance_yards": 160,
        "club_type": "iron",
    })
    assert resp.json()["typical_distance_yards"] == 160

    resp = await auth_client.delete(f"/clubs/{club_id}")
    assert resp.status_code == 204


@pytest.mark.asyncio
async def test_unauthorized_access(client):
    resp = await client.get("/rounds/")
    assert resp.status_code == 401
