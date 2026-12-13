# Stage 7 - Profit and repeatability

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Check | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Second offering cycle | Pass (mechanically) | agritourism | events are per-day; the daily head/owner caps reset each day and the 40-record cap bounds a season; a second day/offering works | `diversified-enterprises.ts:531-567` | source-verified |
| Second settlement cycle | Pass (mechanically) | energy/biogas | once-per-year keys allow a new settlement next year; a same-year repeat is refused | `diversified-enterprises.ts:855-878,1214-1233` | source-verified |
| Denied coverage | Pass | agritourism without non-crop cover is refused with the enabling tool; a lapsed policy does not respond | `diversified-enterprises.ts:523-530`; `non-crop-insurance.ts#policyActive` | source-verified |
| Exhausted caps | Pass | phase/season caps truncate and the dominance guard blocks further capped work | `ancillary-income.ts:36-51,187-197` | source-verified |
| Duplicate annual settlement | Pass | `ALREADY_SETTLED` on repeat; ledger once keys are authoritative | `diversified-enterprises.ts:870-878,1228-1233` | source-verified |
| Retirement | Partial | F18-01 residual pooled-payable shortfall; repeat retirement safe | `diversified-enterprises.ts:1369-1510` | source-verified |
| Invariant durability | Pass | `assertDiversifiedState` bounds event/site/digester records; Night-close invariants cover extended systems | `state/invariants-extra.ts#assertDiversifiedState`; `facade.ts:333-340` | source-verified |
| Terminal NAV | Not verified | no fixed-seed 365-day run | - | runtime not re-probed |
| Economic viability | Not established | capital, annual revenue bands, caps and costs under one seed are unproven; DI-01 can overstate custom-work profit | - | not executed |

## Assessment

Technically **Partially functional**: the diversified income tree is complete
and once-keyed, with a High cost-authority gap in ancillary work (DI-01), a
Medium owner-hour gap (DI-02) and a Medium residual in energy retirement
(F18-01).

Economically **not established**: the per-enterprise bands are provisional,
and no season was run to show that agritourism, energy, biogas and custom work
together beat their capital and liability costs within one year.
