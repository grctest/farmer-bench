# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Second cycle state seams exist | specialty seam, worker skill/certs/fatigue, herd `milkingsPerDay`/`missedMilkings`/`scc`/`mastitis`, parlor/tank machine stamps, `wagesPayableCents` all live on `FarmState`; Night recovery `NIGHT_FATIGUE_RECOVERY_POINTS=12` (`labor.ts:371`) | source-verified |
| Injury/quit availability gates | `workerAvailable` (`labor.ts:499-510`), private `rollInjury` with caller at `labor-system.ts:828`, quit pass at `:881-909`; collect re-checks availability (`registry-livestock.ts:1370-1378`) | source-verified |
| Guard refusals non-destructive | `SPECIALTY_REQUIRED`/`WORKER_UNAVAILABLE`/`MACHINE_OUT_OF_SERVICE`/`MILK_HOLD`/`ANTIBIOTIC_SCREEN_POSITIVE`/`WITHDRAWAL_BLOCKED`/`SCC_DUMPED`/`COOLER_FAILURE`/`TANK_FULL`/`PARLOR_BUSY`/`PARLOR_OVER_CAPACITY` return unchanged state with an enabling tool | source-verified |
| No harness-mint path in milk economics | collect posts a balanced lot at catalog value (`registry-livestock.ts:1795-1804`); quality multiplier stamped once and consumed at sale (`registry-livestock-sales.ts:348-390`); refused lots pay zero with posted disposal | source-verified |
| No-show not on the collect path | `noShowProbFor` live for duties/work orders only — MILK-06 | source-verified |
| Dual hour authority | 1.5 h chore vs 2.5 h/40 cows — MILK-08 | source-verified |
| Prior MILK-01 caveat | specialty persists on the seam, not `WorkerState`; re-confirmed in current source as MILK-01 | source-verified (was historical) |
| Fixed-seed 365-day terminal run | not re-probed (no operator authorization) — MILK-07 | not re-probed |

## Complete trace

- **Public tool/action + schema:** full-season loop: `hire_worker`/`manage_workforce action=hire|specialty|certify`, `train_worker`, `manage_livestock action=set_milking|collect|treat|milk_screen`, `manage_dairy action=bind_tank|service_cooler|cool_tank|treat_mastitis|get_dairy_status`, `sell_product`, `pay_payroll`, plus recovery tools. Schemas as in Stages 1–6 (generated fallback keys in `input-schema-fallbacks.json`, hand-written `get_hire_market` schema at `registry/labor.ts:888-897`).
- **Registration and availability:** all exposed in M/A/E; `manage_livestock`/`manage_dairy`/`sell_product` gated by livestock domain/value-added rules; `hire`/`delegate` gated by external-labor policy.
- **Handler:** `collectProduct` is the only live milking binding; `manageDairy` owns cooling/treatment; `sellLivestockProduct` owns sale gates and settlement; `pay_payroll` owns wage cash.
- **Engine mutation across a season:** worker fatigue recovers nightly and accrues on milking days; injury/illness remove availability and recover; quit leaves wages payable but frees the hand; herd SCC/mastitis drift by cadence, bedding and missed sessions; lactation/dry-off advances (`dairy-operations.ts#shouldDryOff`); parlor wears and can break; wage payable accrues and is paid once; milk lots are stamped and sold.
- **Scheduler/Night caller:** `runNightDomainPasses` and `createFinanceSystem` run every Night inside `runTick`'s canonical system order; `parlorHoursForState` reserves cadence hours; 365 days × 4 phases = 1,460 ticks (`core/calendar.ts`).
- **Persisted state and invariants:** worker seam, herd, machine, inventory and ledger seams validated on Night close and snapshot reads (`assertStateInvariants`); ledger balanced once per posting; `computeNav` counts inventory and wage liabilities in both basis marks.
- **Observation/alert:** per-round `buildObservation` plus status tools disclose the state needed to repeat; no missed-milking or no-show alert (MILK-06); parlor next-tool hint wrong (MILK-02).
- **Ledger/NAV settlement:** one cash leg per payroll, one inventory posting per collect, quality applied once at sale; dual-basis NAV via `scoreFarmRun`.
- **Exact symbols:** `runTick`, `CANONICAL_SYSTEM_ORDER`, `createStandardSystems`, `workerAvailable`, `rollInjury`, `noShowProbFor`, `resignationRisk`, `assertStateInvariants`, `scoreFarmRun`, `computeNav`, `milkOutletBlock`, `settledMilkPricingFromLots`, `NIGHT_FATIGUE_RECOVERY_POINTS`.
- **Evidence class:** source-verified for structure/guard codes; **not re-probed** for a 365-day dispatcher run.

## Technical support (separate result)

**Partially functional.** All state seams required for a second milking cycle persist and are re-read by the live gates; guard paths are specific and non-destructive in source. Missing pieces are MILK-01/02/03/04/06/08 as documented. A fixed-seed terminal run was **not** performed, so no claim is made that a 365-day dairy season completes without harness faults under the current source.

## Economic viability (separate result)

**Not established.** The milker has no separate wage band: `hourlyWageCents` comes from the hired `livestock`/`operator` band and settles through `pay_payroll` with penalties and workers' comp. Milk revenue and SCC/component/withdrawal/temperature deductions are priced from persisted state (`milkComponentPricing`, `milkOutletBlock`, `settledMilkPricingFromLots`), and unpaid wages enter NAV as a liability. However, no 365-day seeded run was executed, so the benchmark's scripted/profitability references cannot be used to assert that the milker specialty is economically profitable. A profitability claim requires an authorized fixed-seed dispatcher probe that records milk receipts, wage/penalty/comp debits and terminal NAV.

## Section-3 stages covered

Stage 10 (failure modes) — source guard codes confirmed; runtime not re-probed (MILK-07). Stage 12 (economics/invariants/repeatability) — partial; economic viability not established.

## Assessment

**Partial.** Repeatability is structurally supported and guard paths fail safely in source, but the audit cannot certify a clean fixed-seed 365-day terminal state and does not infer profitability. Findings MILK-07 (verification gap) and MILK-08 (dual hour authority) are Low; the Medium items in earlier stages are the material blockers to a full verdict.
