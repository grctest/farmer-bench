# Gate 3 — Progressive and bounded

**Verdict: Partially functional (H2 double-charge; missed-milking loss is a one-day penalty, not persistent).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

Missed-session loss, SCC uplift, spoilage, dump share and dry-off overrun accrue under clamps with integer quantity and cash.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | Collect cadence via `manage_livestock action=collect`; `manage_dairy action=service_cooler`/`cool_tank`; `manage_livestock action=collect` at sale (`sell_product`) | source-verified |
| Registration / availability predicate | phase `M/A/E`; Night tick unconditional | source-verified |
| Handler | `productUnitsPerHead` (`livestock-tick-helpers.ts`); `dairyTankTick`/`nextTankTempC`/`tankDumpShare`/`milkSpoilageShare` (`dairy-operations.ts`); `sellLivestockProduct` milk pricing block | source-verified |
| Engine mutation | Per-tick yield: `dailyMilkKg(...) * missedMilkingFactor(min(3,missed)) * (1 - tankDumpShareValue)`; Night `scc` decay 0.75 and `mastitisSccUplift(+300)` per case, `mastitisRiskFromMissedMilking` capped at `1` case and `600` SCC; `tankTempC` clamped `[3, ambient]`; `dumpShare` clamped `[0,1]`; full-dump sets `productUnits: 0` and posts `dumpedMilkLossCents` | source-verified |
| Scheduler / Night caller | `livestock` system `run` → `advanceHerdForTick` | source-verified |
| Persisted state | `HerdState.productUnits`, `.scc`, `.mastitis`, `.missedMilkings`, `.tankTempC`, `.lactationDay`; ledger dump loss | source-verified |
| Observation / alert | `tankDumpNotice` (`WARM_TANK`/`COOLER_FAILURE`); `enterpriseAlerts` `dairy:tank:<id>`; `get_dairy_status.dumpShare` | source-verified |
| Recovery action | `service_cooler` (paid, re-sized to ambient); `cool_tank`; `treat_mastitis`; `collect` restores cadence | source-verified |
| Buyer / disposal gate | `milkOutletBlock` refuses `dumpShare >= 1` (`COOLER_FAILURE`); 4–9 °C settles at `(1 - dumpShare)` | source-verified |
| Ledger / NAV settlement | `dumpedMilkLossCents` uses the calibrated Class III base and component multiplier; integer cents; `settled` once per Night | source-verified |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#mastitisRiskFromMissedMilking`, `#mastitisSccUplift`, `#tankDumpShare`, `#milkSpoilageShare`, `#dumpedMilkLossCents`; `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |

## Gate verdict detail

- **Bounded and integer:** all quantities are daily kg/lb maths clamped at the published ceilings; cash is integer cents via `milkSettlementValueCents` and `dumpedMilkLossCents`.
- **Missed milkings:** `missedMilkingFactor` = `max(0, 1 - missed*0.15)` with `missed` capped at 3, so at most a 45% daily yield cut. The penalty is applied to the next daily accrual and **reset when a later collect sets `missedMilkings: 0`** — it is a same-day/next-day yield haircut, not a permanently lost yield; a later double session in the same day (`missed = milkings - sessionsDone`) is not penalised. This refutes the prompt's "permanently removes yield" clause while preserving bounded loss.
- **SCC and mastitis** accrue and decay under clamps (`scc` floors at 80; `mastitis` unbounded in principle but seeded incidence + suppression).
- **Warm tank:** the graded `dumpShare` is applied **twice** — once in `productUnitsPerHead` (`* (1 - tankDumpShareValue)`) and again in `sellLivestockProduct` (`revenueCents * (1 - dumpShare)`), plus `milkSpoilageShare` on top. At 6 °C steady, the effective injury is `0.6 * 0.6` (H2).
- **Holding too long:** `milkSpoilageShare` is zero at or below `TANK_TEMP_SAFE_MAX_C` (`4`), so milk held for many days in a cold tank never spoils; age-driven spoilage exists only once the tank is warm.
- **Dry-off overrun:** `lactationDay` increments a full step per Night and `dairyDryOffDue` (>= 245) stops `productUnitsPerHead`; the hard cutoff means an un-dried cow loses yield on the tick it crosses 245 but the tick does not block rebreeding. See `M7`-adjacent note; no additional state leak found.

## Regressions for this gate

- **N-P1 (negative):** at `tankTempC = 6` (`dumpShare = 0.4`), one unit of milk must not be reduced by `0.6` *and* `0.6`; the settlement-stage hair-cut should equal `0.6` once.
- **P-P1 (positive):** at `tankTempC = 3`, `dumpShare = 0`; `milkSpoilageShare(3, 24) === 0`; a full warm tank at 9 °C sets `COOLER_FAILURE` and zeroes `productUnits` once.
