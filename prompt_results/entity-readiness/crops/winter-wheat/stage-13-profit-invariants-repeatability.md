# Stage 13 - Profit, invariants and repeatability (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified + source arithmetic; runtime **not re-probed**.
- **Prompt contract:** reconcile a 365-day-plus-boundary winter wheat year through inputs, harvest and the 600c/bu sale (plus straw), receivables, inventory, NAV; verify the ledger and NAV on both sides of Day 365; repeat for rotation memory and pathogen pressure; guard paths fail safely; do not infer profitability.

## Claimed behaviour

The books should span the autumn establishment year and the summer harvest year, and the crop should be repeatable.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Fixed-seed run | Not performed (forbidden) | Context in README |
| Revenue arithmetic | Source-verified | 80 bu/ac x 600c = 48,000c/ac = $480/ac; 40 ac = $19,200 ceiling gross (+ straw at `STRAW_BEDDING_CENTS_PER_KG`) |
| Input arithmetic | Source-verified | `seed-winter_wheat` 1c/seed x 1,350,000 = $13,500/ac; variety flat cost 3,800c/ac; provisional seed share 10% of gross |
| Two-sided bookkeeping | Supported | Costs post in year 0 (`postLedgerEntry`), harvest revenue in year 1; inventory fields and history persist across the boundary (`advanceFieldCrop` keeps annual stands) |
| Rotation memory | Pass (source) | `refinedRotationQualityFactor` +2% after a legume; `rotationPathogenPressure` for successive small grains (`sorghum_small_grain`); bounded 4-season history |
| Guard paths | Pass (source) | late planting void; untrafficable; combine downtime; wet bin heating; severe moisture rejection; un-vernalized stand held vegetative |
| Economic viability | Not established | No run; seed SKU arithmetic is 28x negative at ceiling |
| Terminal state in 365 days | Fail for the entity | The crop cannot be harvested in the default horizon (WW-01) |

## Trace

Season: `createRun` -> autumn plant -> agronomy ticks through day 365 -> year rollover -> spring ticks -> harvest (blocked by WW-03 in the whole-field path) -> store/dry -> sale -> `postLedgerEntry` -> `scoreFarmRun` -> NAV.

## Findings

- WW-01 (Critical), WW-02 (High), WW-03 (High) are the constraints on this stage.
- No source-level evidence that the stand is discarded at the boundary; the opposite is source-verified.

## Notes

Technical support is partial; economic viability is not established. No runtime probe.
