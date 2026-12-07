# Stage 5 — Rejection taxonomy

Which label cuts actually refuse a public spray booking, and where every other cut is priced, booked or rejected.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | every reason is enumerated in `ALL_LABEL_REASONS` (`application-constraints.ts:129-146`) |
| Reachable | Pass | reasons surface through `applicationViolationReasons` |
| Executed | Pass | refusal decided by `isBlockingLabelReason` (`work-order-label-checks.ts:305-313`) |
| Effective | Partial | blocking set is larger than the documented legal-mirror set; strict is default |
| Observable | Pass | `LABEL_VIOLATION` blocks + `warnings` |
| Settled | Pass | non-blocking cuts record violations (`applySprayLabelChecks` loop) |
| Repeatable | Pass | deterministic |

## Per-stage trace

- **Tool / schema:** `spray_field`.
- **Registration / availability:** `fieldWorkToolEntries`.
- **Handler:** `checkZoneSprayBlocks` / `checkStandardSprayBlocks`.
- **Engine mutation:** `recordViolation` per priced cut (`work-order-label-checks.ts:194-204`).
- **Scheduler / Night caller:** Night inspection consumes violations (compliance; stage 6).
- **Persisted state / invariants:** compliance violation counters per kind.
- **Observation / alert:** warning strings (`over_rate:`, `high_wind`, `bloom_spray:`, `inversion:`, `rainfast_not_met`, `temperature_outside_label`, `annual_rate_exceeded`, `stage_cutoff`, `plant_back_interval`, `buffer_setback`, `rup_uncertified`).
- **Ledger / NAV:** none directly; fines via compliance at Night.
- **Source symbols:** `[[src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS]]`, `[[src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason]]`, `[[src/farmbench/engine/application-constraints.ts#ALL_LABEL_REASONS]]`.
- **Evidence class:** source-verified.

## Actual taxonomy

Hard-blocked in **standard** (`BLOCKING_LABEL_REASONS`, `work-order-label-checks.ts:276-283`): `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`.

Hard-blocked additionally when strict (`STRICT_BLOCKING_LABEL_REASONS`, `:291-302`): `STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`.

Because `strictLabelPolicy` defaults to `true` (finding L-B), the strict set is effective on ordinary bookings even though the prompt's expected public taxonomy is PHI/REI/PLANT_BACK/BUFFER (the code also blocks `CROP_UNLABELED`, and in practice the nine strict reasons).

Always priced/booked, never blocked: `TEMPERATURE`, `STAGE_WINDOW`, plus the strict-only reasons when a policy is explicitly `standard`. Under-rate (<85% of max) is also priced with a `spray_label` violation (`:205-213`).

**Stage verdict: Partially functional.**
