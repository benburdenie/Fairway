export interface User {
  id: number;
  username: string;
  email: string;
  handicap_index: number | null;
  created_at: string;
}

export interface HoleScore {
  id: number;
  round_id: number;
  hole_number: number;
  par: number;
  strokes: number;
  putts: number | null;
  fairway_hit: boolean | null;
  gir: boolean | null;
  tee_shot_outcome: 'fairway' | 'rough' | 'bunker' | 'water' | 'ob' | 'green' | null;
  approach_distance_yards: number | null;
  club_used_tee: string | null;
  club_used_approach: string | null;
  penalty_strokes: number;
  score_to_par: number;
  score_label: string;
}

export interface Round {
  id: number;
  user_id: number;
  course_name: string;
  course_rating: number | null;
  slope_rating: number | null;
  tee_color: string | null;
  total_score: number;
  total_putts: number | null;
  fairways_hit: number | null;
  fairways_total: number | null;
  greens_in_regulation: number | null;
  weather_conditions: string | null;
  notes: string | null;
  played_at: string;
  created_at: string;
  score_differential: number | null;
  gir_percentage: number | null;
  fir_percentage: number | null;
  holes: HoleScore[];
}

export interface RoundSummary {
  id: number;
  course_name: string;
  total_score: number;
  played_at: string;
  score_differential: number | null;
  gir_percentage: number | null;
  fir_percentage: number | null;
  total_putts: number | null;
}

export interface Club {
  id: number;
  user_id: number;
  name: string;
  typical_distance_yards: number | null;
  club_type: string | null;
}

export interface Insight {
  id: number;
  round_id: number;
  insight_type: string;
  content: string;
  raw_stats: Record<string, unknown> | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  created_at: string;
}

export interface TrendStats {
  rounds_analyzed: number;
  scoring_avg: number;
  best_score: number;
  worst_score: number;
  avg_putts: number | null;
  avg_gir_pct: number | null;
  avg_fir_pct: number | null;
  handicap_estimate: number | null;
  trend_direction: 'improving' | 'declining' | 'stable';
  score_trend_per_round: number;
}
