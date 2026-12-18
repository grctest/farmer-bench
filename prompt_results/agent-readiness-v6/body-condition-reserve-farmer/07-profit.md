# Stage 7 — Profit (watched vs. neglected vs. frozen vs. under-fed)

**Stage verdict: Not verifiable.** No fixed-seed 365-day run was executed (operator forbids tests/probes and no live model). Source-verified mechanisms establish that condition watching *can* change survival, production, cull condition, inventory, cash and NAV in the intended direction; they cannot establish that the persona is profitable on seed 1 or any seed. Generic/reference profitability does not prove this persona — the committed reference artifact records all three reference attempts as `profitable: false` (`lat.md/scoring.md`, committed-artifact class).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Reads: `get_herd_status`, `get_observation`, `get_welfare_report`, `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_livestock_guide`, `manage_forage status`. Mutations: `manage_livestock action=feed|water|reserves`, `manage_water`, `manage_forage budget`, `cull_livestock`, `sell_product` (schema exposure gap BC-04 applies to the herd-mutation tools). |
| Reachable | Pass | All reads phase `*`; mutations phase M/A/E with livestock/domain prerequisites; sale outlets share the authoritative `livestockSaleGate`. |
| Executed | Pass (mechanism) | Night tick folds sufficiency into production, condition and mortality; ledger/scoring settle the result. Not runtime-probed. |
| Effective | Pass (mechanism) | Surviving head, health and condition rescale herd NAV; cull/sale prices apply condition and procedure factors; consumed feed is expensed from inventory; water care/fills post published costs. |
| Observable / recoverable | Pass | `get_nav_breakdown` reconciles asset/liability parts; statements derive from the same journal; `get_herd_status` exposes condition/reserves/care/withdrawal; alerts name enabling tools. |
| Settled / durable | Pass | `scoreFarmRun` always returns holding + forced-liquidation bases; `assertStateInvariants` and `assertLedgerBalanced` hold at night close and on reads; `assertNavBreakdownReconciles` keeps parts summing to whole. |
| Repeatable / economical | **Not verifiable** | A second cycle / full-season path is structurally repeatable, but no 365-day dispatcher run was executed; profitability and guard-path behavior under seed 1 remain unproven. |

## Complete trace — comparative mechanisms

| Lever | Watched / timely top-up | Neglected / under-fed | Frozen water | Source (source-verified) |
|---|---|---|---|---|
| Sufficiency | `feedSufficiency = waterSufficiency = 1` when cover is adequate | <1 → production scaled by `min(feed,water)` | drinkable share falls with `waterFreezeFraction`; physical reserve retained but not consumed | `livestock-tick-helpers.ts#herdSufficiency`, `livestock.ts:240-269,267,317`, `waterAvailabilityForHerd` |
| Condition | `conditionDrift` +0.02/day when healthy & fully fed; history trends rising/steady | feed −0.25, water −0.35, disease −0.2 per unit shortfall | water shortfall −0.35 | `livestock-reserves.ts#conditionDrift`, `livestock-depth.ts#bcsTrend` |
| Mortality | shortage rate terms vanish | `dailyMortality` feed +0.02/water +0.035/condition terms; `settleMortality` debt | water term drives loss | `livestock-reserves.ts#dailyMortality`, `livestock-tick-helpers.ts#settleMortality` |
| Production | `productionSufficiency = 1` | output scaled down toward zero | scaled by drinkable share | `livestock.ts:267,315-317` |
| Cull / sale | `cullValueCents` condition factor up to 1.0; `procedureAdjustedSaleCents` clean-record premium | thin cull realizes 60% of prime weight-value (factor 0.6 at score 1) | indirect via condition/health | `livestock-breeding.ts#cullValueCents`, `livestock-sale-gate.ts#procedureAdjustedSaleCents`, `animal-care.ts:1360-1365` |
| Inventory / cash | feed debited from inventory at book value; water care/fills post published costs; emergency hay/silage bought once per year at nominal | same consumption but lower output; no free rescue | thaw/heat costs posted | `registry-livestock.ts#feedLivestock|#waterLivestock`, `forage.ts#applyForageBudgetClosure`, `livestock-tick.ts#finalizeHerdTick` |
| NAV | `livestockNavValueCents` rescales by surviving head/health/condition; both bases in `scoreFarmRun` | head/condition loss writes herd NAV down once | condition/health write-down | `zone-observability.ts#livestockNavValueCents`, `scoring.ts#scoreFarmRun|#computeNav|#forcedLiquidationNav` |

## Economic verdict (separate from technical support)

- **Technical support:** the full condition-watch → top-up → survival/production → settlement chain is live in source (stages 1–6).
- **Economic viability:** **unproven.** Source proves directional effects but not a positive-NET outcome on a fixed seed. The committed reference artifact's attempts are `profitable: false` on the lens seeds (`lat.md/scoring.md`); that is dated, non-persona evidence. No seed-1 watched-vs-neglected delta was measured here because no run was executed and no live model was invoked.
- **Do not infer** that the persona is profitable from the existence of the mechanisms, nor from generic reference data.

## Notes / limitations

- No `runtime-probed` claims in this report.
- Sale outlets share the authoritative gate (`LIVESTOCK_SALE_GATE_CODES`); condition cannot be forged by a caller label in the cull/sale paths (BC-03 resolved).
- `deferredSaleClawbackCents` and `terminalSettlementPayout` are the forced-basis settlement authorities; holding attempts post no terminal payout (`lat.md/scoring.md`).
