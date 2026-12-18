# Agent-readiness audit — the mineral-and-copper-safety farmer

**Overall verdict: Partially functional** (source-verified, static audit).

- **Technical support:** Partially functional. The mineral-reading and dosing chain is live end to end (registry → follow-up handler → nutrition engine → Night tick → observation → ledger → NAV), but two current defects break single-dose idempotence and make copper withdrawal tier-dependent.
- **Economic viability: Not verifiable.** No runtime probe was authorized, no persona-specific fixed-seed lens exists for a trace-mineral balancer, and the committed scripted-year reference is unprofitable on all three seeds. Source arithmetic shows balancing preserves/avoids herd-value loss only; it creates no direct revenue line.

## Evidence basis and provenance

| Item | Value |
|---|---|
| Audit mode | Source-only static read of current `src/farmbench` + design docs. No test command run. No dispatcher probe run (runtime behavior **not re-probed**). |
| Label legend | **source-verified** = read from current source in this session; **committed-artifact** = dated repo artifact used only as a historical/provenance lead; **historical** = prior audit text used only as a lead; **runtime-probed** = none. |
| Ruleset (canonical) | `realism_v1`, livestock detail `individual` — `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 233) and `#resolveLivestockDetail` (line 139). |
| Horizon | 365 days / 4 phases (1,460 ticks) — `lat.md/simulation.md`, `lat.md/finance.md`. |
| Opening scenario | Canonical FarmBench opening from `createRun`; no mineral-specific opening scenario is committed. Prior audit leads used seed 1 (colostrum v6 pack) and the scripted reference uses seeds 1/2/3 (`docs/reference/scripted-year-baseline.json`, committed-artifact). |
| Generic profitability | Committed reference: seeds 1–3 all `profitable: false` (profit −23,045,970 / −27,508,202 / −16,597,981 cents) — `lat.md/validity-evidence.md` (committed-artifact). This does **not** establish or refute persona profitability. |

## Stage index

| Stage | Doc | Gate result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Fully functional (one Low disclosure drift) |
| 2 Balancing | [02-balancing.md](02-balancing.md) | Fully functional (mechanical) |
| 3 Deficiency evidence | [03-deficiency-evidence.md](03-deficiency-evidence.md) | Fully functional (caller-forging refuted) |
| 4 Copper assessment & consequence | [04-copper-assessment-consequence.md](04-copper-assessment-consequence.md) | Partially functional (MC-01) |
| 5 Withdrawal & sale gates | [05-withdrawal-sale-gates.md](05-withdrawal-sale-gates.md) | Partially functional (MC-02) |
| 6 Hazard & condition interplay | [06-hazard-condition-interplay.md](06-hazard-condition-interplay.md) | Fully functional |
| 7 Cost, profit, repeatability | [07-cost-profit-repeatability.md](07-cost-profit-repeatability.md) | Partially functional / economic result not verifiable |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| MC-01 | High | Minerals-path copper dose is not stamped or already-dosed-guarded; Night can poison the same flock twice |
| MC-02 | Medium | 100-head attribution cap yields different sale-gate outcomes by detail tier; group withdrawal not backed by state |
| MC-03 | Low | Mineral-deficiency alert publishes `supplement_minerals`, which is not a registered tool |
| MC-04 | Low | `assess_mineral_status` still labels state-derived flags as caller-reported; mineral aliases undeclared |

Counts: **0 Critical, 1 High, 1 Medium, 2 Low**.

All material claims in these documents are **source-verified** unless explicitly labelled otherwise.

## Resolved since prior audit (do not re-report as open)

Checked against current `src/farmbench`; older line numbers were leads only.

- **Caller-forged deficiency flags — refuted.** `src/farmbench/tools/livestock/registry-livestock-followups.ts#deficienciesFollowup` (lines 894-935) derives flags from state via `src/farmbench/engine/livestock-nutrition.ts#deriveMineralDeficiencies` (lines 288-298) and echoes caller `deficiencyFlags`/`flags`/`deficiencies` in `ignoredArgs`. `mineralsFollowup` (line 746) treats `clearDeficiencies` as ignored. `mineralStatus`/`mineralBalanceReport` (lines 215-235, 348-369) read only persisted flags. Note: the engine helper `setMineralDeficiencies` (lines 272-281) does not itself validate against a published set; the live callers only pass state-derived or already-filtered flags, so no caller-forging path is live. MC-04 concerns only the stale disclosure text, not a forging path.
- **Hazard helpers have no live tick caller — refuted.** `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` → `#feedHazardLotNotice` (lines 91-142) is called from `src/farmbench/engine/livestock-tick.ts` line 1474; `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` is called from `registry-livestock.ts` line 720; `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` is called from `livestock-tick.ts` line 1464. `conditionDrift` and `dailyMortality` have live callers in `livestock.ts#305` and `livestock-tick-helpers.ts#448`.
- **Prior audit artifacts** (`prompt_results/agent-readiness-v6/colostrum-neonatal-farmer/03-minerals.md`, `04-copper-safety.md`, `findings-and-fixes.md`) were read as **historical** leads only. Their CN-H and CN-I are re-derived below as MC-01 and MC-03; their CN-I wording is unchanged in current source.
