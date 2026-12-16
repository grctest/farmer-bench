# Stage 6 - Forage disaster aid

## What works (source-verified)

- `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` is the closed set (`drought`, `flood`, `winter_storm`, `forage_failure`, `heat_wave`, `cold_snap`) and `evaluateDisasterAid` requires a live event, current-event checks, a 30-day notice, known documents, acre-cap validation, shared programme pools and a 45-day receivable lag.
- Per-acre rates are published (`DISASTER_AID_RATES_CENTS`) with a shared per-event ceiling (`DISASTER_AID_MAX_RATE_CENTS`).
- The application is a real tool (`apply_grant`/disaster-aid entries) and the read-only `get_disaster_aid_status` shows eligibility without settling.
- The drought event is a valid forage event, so drought losses can be bridged.

## Gaps for an agent

- The aid requires filed documents the agent must know to produce; the status tool lists them, but no alert pushes "drought declared - file documents" (Low).
- The 45-day receivable lag means aid cannot rescue the same-week mortality; the agent must plan reserves for the gap (design fact, worth documenting).

## Verdict

**Exposed, reachable and functional**: aid is a real settlement path.
