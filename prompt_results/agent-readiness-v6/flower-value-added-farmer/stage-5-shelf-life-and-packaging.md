# Stage 5 — Shelf life and packaging — flower value-added farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | Night pass | `engine/value-added-processing.ts#advanceProcessingNight`, `engine/labor-system.ts#runNightDomainPasses` | owner-only Night expiry pass live | source-verified |
| Effective | spoilage haircut | `SHELF_LIFE_SPOILAGE_SHARE` (0.6), `GRADED_LOT_ID_SUFFIX` | one-time value haircut on expiry | source-verified |
| Observable | alerts | `engine/observe-alerts.ts#valueAddedAlerts`, `#postharvestAlerts` | generic shelf-life notices | source-verified |
| Reachable | packaging state | `engine/value-added-processing.ts#processValueAddedBatch` | no packaging field/action (VA-04) | source-verified |

## Trace

- **Exposed / reachable:** dated shelf life is carried on finished lots.
- **Executed / effective:** Night pass applies the expiry haircut once.
- **Observable:** generic alerts; no packaging readout.
- **Settled / repeatable:** one-time spoilage; no runtime replay.

## Gaps

- VA-04 (Medium): add `packagingState` and a grade-preserving packaging action.

## Verdict rationale

Shelf life and spoilage are live; the persona's packaging step has no state effect.
