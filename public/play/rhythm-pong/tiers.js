// Same content as config/games/rhythm-pong.tiers.json, for opening by double-click. Keep the two equal.
window.RP_TIERS={
  "GENTLE": {
    "paddle_width_ratio": 0.26,
    "ball_speed_px_per_sec": 260,
    "bpm": 88,
    "max_bounce_angle_deg": 28,
    "magnet_assist_px": 45,
    "enable_dynamic_pacing": true,
    "miss_penalty": "none",
    "bgm_track": "retro_soul_88bpm"
  },
  "ACTIVE": {
    "paddle_width_ratio": 0.20,
    "ball_speed_px_per_sec": 360,
    "bpm": 106,
    "max_bounce_angle_deg": 38,
    "magnet_assist_px": 25,
    "enable_dynamic_pacing": true,
    "miss_penalty": "reset_combo_only",
    "bgm_track": "classic_disco_106bpm"
  },
  "TURBO": {
    "paddle_width_ratio": 0.13,
    "ball_speed_px_per_sec": 560,
    "bpm": 130,
    "max_bounce_angle_deg": 48,
    "magnet_assist_px": 0,
    "enable_dynamic_pacing": false,
    "miss_penalty": "end_streak_and_speed_reset",
    "bgm_track": "arcade_electro_130bpm"
  }
}
