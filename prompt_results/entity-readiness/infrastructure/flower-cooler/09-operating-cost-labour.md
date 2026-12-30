# 09 — Operating cost and labour

**Verdict:** Fully functional (source-verified) with a low-severity over-charge (FC-L1).

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Cost formula | energy `900 c × clamp(1 + (10 − T) × 0.1, 0.5, 3)`; handling `200 c × clamp(1 + (RH − 80)/100, 0.5, 2)`; integer cents | `infrastructure-assets.ts#flowerCoolerOperatingCostCents` (796-828) | source-verified |
| Night caller | `postFlowerCoolerOperatingCost(state, clock)` runs at Night inside the market system | `market-system.ts:572` (inside `clock.phase === 'night'`) | source-verified |
| Ledger | one `postLedgerEntry` per structure per day: `utilities` debit (energy), `storage` debit (handling), `cash` credit (total); once-key `flower-cooler-operating:<id>:<year>:<day>` | `infrastructure-assets.ts#postFlowerCoolerOperatingCost` (835-880) | source-verified |
| No caller cost | the only writer is the Night pass; there is no tool parameter for cost or kWh | `postFlowerCoolerOperatingCost`; no registry entry writes it | source-verified |
| Budget / score | `flowerEnterpriseBudget.coolerCents` allocates the {build + operating} cooler pool across crops by bunch activity (largest-remainder allocation), and `scoreFarmRun` is a NAV delta so the cash debit reduces profit directly | `flower-enterprise.ts#flowerCoolerAllocation` (358-415), `flowerEnterpriseBudget` (808-940); `scoring.ts#scoreFarmRun` (1408) | source-verified |
| Construction | 400,000 c construction cost + 24 owner hours (02) | `buildFlowerCoolerStructure` | source-verified |
| Labour | no per-hold labour charge; the flower cut crew (`postFlowerCutLabour`) covers cutting, not cooling. `hold_flowers` is free | `labor.ts#postFlowerCutLabour`; `holdFlowers` | source-verified |

## Trace

- **Exposed:** no dedicated tool; cost is automatic.
- **Reachable:** every flower cooler structure in `state.structures` is billed once per Night.
- **Executed:** the Night caller mutates `state.ledger` and recomputes `finance.cashCents` from the ledger.
- **Effective:** the cost is derived from the persisted setpoints, so it moves with FC-M1 once setpoints are settable; today it is fixed at `1710 c/day` (900 × 1.65 = 1485 energy, 200 × 1.125 = 225 handling) for 3.5 °C / 92.5 %.
- **Observable:** ledger memo starts with `FLOWER_COOLER_OPERATING_MEMO_PREFIX`; `flowerEnterpriseBudget` (budget rows with posting ids) and `flowerEnterpriseObservation` publish the cost.
- **Settled:** one once-keyed entry per day → no double post on replay.
- **Repeatable:** next day, new once-key → repeats.

## Gaps

- **FC-L1 (Low):** no load/failure guard — an empty cooler and a failed cooler both post the full daily cost. Recommended: skip or scale by `structureProvidesService` and `flowerCoolerLoadBunches > 0`.
- No energy cost for the `build_structure` owner hours beyond wellbeing (`workedHoursToday`), which is consistent with the other builds.
