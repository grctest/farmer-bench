# Stage 10 — Alerts and observation (`strawberry`)

**Verdict: Partially functional.** Care alerts and provisional disclosure are visible; age/load absent from compact observation.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Prune/thin alerts with field-scoped ids | S | `perennial-blocks.ts#perennialBlockAlerts:711–740` | pass |
| `late > 30` severity (prune high, thin medium) | S | `perennial-blocks.ts:719`, `:734` | pass |
| Enabling tools registered | S | `registry/perennial-blocks.ts:102`, `:131`, `:723`, `:738` | pass |
| Alerts reach `buildObservation` | S | `observe-views.ts:2794`; `observe.ts#buildObservation:2170` | pass |
| One-year payback: no payback alert once bearing and realizable > cost | S | `observe-alerts.ts#perennialPaybackAlerts:824–851` (`yearsToBearing = 0`, realizable 1,540,000 > 600,000 → continue) | pass |
| Provisional tag disclosed before commitment | S | `registry/perennial-blocks.ts:285–287` | pass |
| `FieldObservation` carries age/load | S | `observe.ts#FieldObservation:674–740`; age/load only at `registry/perennial-blocks.ts:349–363` | fail P-08 |

## Trace

`perennialBlockAlerts` → `buildObservationTail` `allAlerts` (`observe-views.ts:2785–2805`) → provider prompt → registered enabling tools → no ledger/NAV → invariants unchanged. `get_perennial_profiles` attaches `provisional` only for `FAST_BEARING_PERENNIAL_PROVISIONAL.cropId`, so an agent can learn the yield/price are unverified before paying; no enabling tool points to a trial source because none exists (P-13).
