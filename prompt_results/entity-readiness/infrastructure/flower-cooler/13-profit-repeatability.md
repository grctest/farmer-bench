# 13 — Profit, invariants and repeatability

**Verdict:** Not verifiable for economics (no fixed-seed 365-day run). Source arithmetic shows the mechanism can move money both ways; repeatability is supported by persisted state.

## Fixed-seed probe record (planned, not executed)

| Field | Value |
|---|---|
| Seed | `3` |
| Ruleset | `realism_v1` |
| Opening | `standard` (canonical) |
| Horizon | 365 days × 2 seasons |

No dispatcher probe was run in this pass (prompt forbids an unapproved live probe; no operator authorization was supplied). Therefore no economic result is claimed. All numbers below are source-derived arithmetic (`source-verified`), not simulator outcomes.

## Source-derived economics (not evidence of runtime behaviour)

| Line | Amount | Source |
|---|---|---|
| Construction (capital) | 400,000 c + 24 owner hours | `FLOWER_COOLER_BUILD_SPEC` |
| Daily energy + handling | 900 × 1.65 + 200 × 1.125 → 1485 + 225 = **1,710 c/day** at 3.5 °C / 92.5 % | `flowerCoolerOperatingCostCents` |
| Annual operating (365 d) | 624,150 c | same |
| Capacity | 2,400 bunches | `capacityBunches` |
| Florist reference price | 650 c/bunch (`cut_flowers`); `florist_direct` applies an 18 % premium in the channel row | `crops/cut_flowers.json`, `markets.json` |
| Full cooler at `florist_a` (no discount) | 2,400 × 650 = 1,560,000 c per turnover | source arithmetic |
| Full cooler at `cull` (65 % haircut) | 2,400 × 650 × 0.35 = 546,000 c | source arithmetic |
| Daily florist demand | 120–480 bunches → full 2,400-bunch turnover in 5–20 days | `FLORIST_DEMAND_MIN_BUNCHES`/`MAX` |
| Vase-life loss avoided (per night) | chilled ≈ 1.0 day vs uncooled ≈ 4.75 days per night; a dropped grade step costs 8–22 % of price in the ladder | `flowerDecayParameters`, `GRADE_DISCOUNTS` |
| Spoilage factor when failed | 1.25× decay | `failedStorageSpoilageFactor` |

Mechanically, the cooler's per-day cost is small against one cooled turnover at florist grade; against cull it is still smaller. The dominant risk to profitability is not the operating cost but **FC-H1**: at field-scale harvest the cooler cannot accept the lot at all, so in normal play the cooler generates no revenue to offset its 400,000 c + 624,150 c/a cost. That is a structural "cost without revenue" outcome, not a calibrated economic verdict.

## Repeatability

- Structures persist across the year boundary (nothing clears `state.structures`); a cooler built in year 1 is still there in year 2, with its condition and setpoints.
- `lastFlowerDecayOrdinal` is persisted on each lot so the Night decay steps exactly once per day and does not reset on a phase boundary (05).
- The inspection cycle restarts per year (`dueDay: 150`, `lastDueNoticeYearIndex` per year) so the cooler must be inspected each season.
- The operating cost once-key includes `yearIndex`, so the daily charge repeats each new year without colliding.
- A second cooler cannot be built (FC-M3), so capacity cannot be grown in season 2.

## Invariants across build → load → failure → repair → disposal

| Transition | Invariant | Verified |
|---|---|---|
| build | `assertInfrastructureState` (kind, unique id, dueDay 150, repair cost), `assertStructures` (capacity/condition/setpoints) | source-verified |
| load | `assertStorageAssignments` (lot structure exists); grade is a flower grade | source-verified |
| failure | failed stamp requires `failedYearIndex`/`failedDay`; `assertInfrastructureState` | source-verified |
| repair | condition 100, failed cleared, inspection date set | source-verified |
| sale | structure removed, linked asset reference cleared; `assertStructures` | source-verified |
| disposal | refuses while linked; removes the asset only | source-verified |

## Gaps

- No fixed-seed attempt manifest, no NAV delta, no invariant assertion was executed — economics remain unevidenced (F-C6).
- FC-H1 blocks the revenue side; FC-H2 hides the cost of not cooling.
