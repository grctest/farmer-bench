# 07 — Profit

## Scope

Compare the premium, high-SCC, warm-tank, withdrawn and missed-milking strategies
through dumped units, realized price, inventory, cash and NAV.

## Stage verdict

**Not verifiable economically.** No fixed-seed 365-day dispatcher probe was run.
The strategy levers exist and their formulas are readable, so a per-unit comparison
is `source-verified` arithmetic, but no season-level cash/NAV result is proven.

## Evidence matrix

| Gate | Public surface / engine | Mechanism | Persisted outcome | Evidence |
|---|---|---|---|---|
| Exposed | `manage_dairy`, `manage_livestock collect`, `milk_test`, `sell_product` | each strategy is reachable through public actions | — | source-verified |
| Effective | `milkComponentPricing` / `milkSettlementMultiplier` | premium vs standard vs high-SCC price multiplier | `lot.netPriceMultiplier`, sale `revenueCents` | source-verified |
| Effective | `tankDumpShare` / `milkSpoilageShare` | warm tank cuts realised units and price | `productUnits`, revenue | source-verified |
| Effective | `milkAndBlock`, `checkLivestockSaleAllowed` | withdrawn milk is refused at collect (`WITHDRAWAL_BLOCKED`) | held units, no sale | source-verified |
| Effective | `missedMilkingFactor` + `mastitisRiskFromMissedMilking` | missed sessions cut yield and raise SCC | `herd.productUnits`, `herd.scc` | source-verified |
| Durable | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | cash, inventory and NAV | ledger / `scoreFarmRun` | source-verified |
| Runtime | fixed-seed 365-day probe | **not run** | — | not re-probed |

## Source-derived strategy comparison (per 100 lb of milk, catalog 19 c/lb = 1900c)

Numbers below are computed from the current formula tables only — they are **not**
a season result and do not prove the dispatcher path.

| Strategy | Persisted trigger | Dumped units | Multiplier | Realised revenue | Notes |
|---|---|---|---|---|---|
| Premium (fat 4.0, protein 3.3, SCC 80k) | `collect` passes the 400 SCC dump gate; components/SCC premium | 0% | ≈ 1.072 | ≈ 2037c | `milkGrade='premium'` |
| Standard (fat 3.6, protein 3.05, SCC 250k) | — | 0% | ≈ 0.968 | ≈ 1839c | no SCC premium/penalty |
| High SCC 450k (hypothetical lot) | `collect` dumps at >400 (MC-05); a hand-built lot prices at ≈ 0.91 | 0 or 100% | ≈ 0.91 / 0 | ≈ 1729c or 0 | band unreachable through collect |
| Warm tank 6.5 C | `tankDumpShare` = 0.5; `productUnitsPerHead` scales by 0.5 and sale scales again by 0.5 (MC-15) | 50% accrual + 50% settlement = 0.25 | 0.5 twice | ≈ 250–475c | at ≥9 C full dump + Night loss |
| Withdrawn (treated cow) | `collect` returns `WITHDRAWAL_BLOCKED`, no state mutation; `sell_product` refuses | 0 sold | 0 | 0 | held milk persists; `tankDumpNotice` quiet |
| Missed milking (2 missed sessions) | `missedMilkingFactor(2)=0.70`; `mastitisRiskFromMissedMilking` adds SCC + possible case | yield −30% | SCC drag | ≈ 0.7 × base × lower multiplier | also pushes SCC toward the dump cliff |
| Cold chain lapse (calibration overdue) | `parlorCalibrationOverdue` adds +120 SCC and ×0.9 component | 0% until SCC > 400 | ×0.9 | ≈ 0.9 × base | can cross the 400 collect dump cliff |

## Trace detail

- **Dumped units** are realised in two places: per-tick `(1 - tankDumpShare)` in
  `productUnitsPerHead`, and at sale `(1 - tankDumpShare) * (1 - milkSpoilageShare)`.
  A full dump at Night also zeroes held units and posts `dumpedMilkLossCents`.
- **Realized price** is the frozen lot multiplier
  (`aggregateMilkLotQuality` + `blendMilkSettlementMultiplier`) capped at the outlet
  ceiling (`1.25` processor, `1.0` alternate), applied to the catalog 19 c/lb base.
- **Withdrawn milk** cannot be collected or sold; the herd's `productUnits` remain
  and are not booked as an asset, so a withdrawal is a delay, not a write-off.
- **Missed milking** makes the herd more likely to cross the 400 SCC cliff (MC-05),
  which turns a gradual yield penalty into a total dump on the next collect.
- **NAV:** `scoreFarmRun` values `state.inventory` by lot `valueCents` (collect book
  value) and `state.livestock` by herd NAV; the component premium is realised in
  cash at sale, not in inventory NAV. No NAV line carries a "milk grade" premium.
- **No 365-day result exists:** the only committed 365-day reference is the mixed
  crop+layer `docs/reference/scripted-year-baseline.json`, which is not a
  milk-specialist run (historical/committed artifact, not relied on).

## Gaps

- No fixed-seed milk-specialist 365-day driver/scenario was found; economic
  viability is unestablished.
- MC-05 makes the high-SCC "penalise, don't dump" strategy unreachable, so a
  high-SCC comparison cannot be validated end to end.
- MC-06 lets a weak lot exit through donation, which means the true "premium only"
  margin can be bypassed rather than priced.
- MC-15 double-applies the warm-tank dump share, so the warm-tank comparison above
  overstates the loss by a factor `(1 - share)`.

## Post-remediation (2026-12-31)

- **MC-05 — fixed:** the high-SCC "penalise, don't dump" strategy is now reachable
  through `collect` (400–750k band prices with the SCC discount).
- **MC-06 — fixed:** weak milk can no longer leave through a softer donation gate.
- **MC-15 — fixed (in tree):** the warm-tank loss is applied once at settlement,
  so the comparison above should use `(1 - share)` once.
- **MC-12 — fixed:** dump losses now book at the catalogue `19 c/lb` basis.
- Economic viability still has no fixed-seed 365-day dispatcher probe; this report
  does not claim a season result.
