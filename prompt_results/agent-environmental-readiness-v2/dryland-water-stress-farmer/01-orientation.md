# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` publishes soil water, texture, field capacity/wilting
  point, the stress index and (through `get_nutrient_status`-style views) the
  ET/Ky diagnostics; `waterStressKyDiagnostics` names the stage Ky and whether
  the stage fell back to the crop's overall Ky.
- `get_climate` publishes the active regime; `get_weather_forecast` gives 1-7
  day point forecasts with confidence bands (premium bands behind
  `weather_premium`).
- Rain is on the field record (`rainMmLast24h`, Night-written) and in the
  observation's anchor-gap fields.

## Gaps for an agent

- No readout combines stored soil water, forecast ET demand and the stage Ky
  into "days until stress at this stage" - the agent must estimate (Medium,
  shared with stage 3/4).
- The drought notion is split: `drought` (event active) drives rain suppression
  in the agronomy pass, while `droughtActiveForState` drives the 1.5x ET and
  other regime-aware reads; a drought *regime* without a drought *event* is
  treated differently in different places (Medium).

## Verdict

**Exposed and functional** for the raw state; the joined decision view is
missing.
