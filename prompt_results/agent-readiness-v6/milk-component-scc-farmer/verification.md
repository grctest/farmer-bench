# Verification

This file records how each claim in the milk-component/SCC audit was derived, what
evidence class it carries, and what was deliberately not done.

## Constraints honoured

| Constraint | Status |
| --- | --- |
| No tests, test commands, full check chain or CI | Honoured — nothing was executed |
| No live model provider / LLM API | Honoured |
| No fixed-seed public-dispatcher probe | Honoured — no dispatcher call was made |
| No `runtime-probed` claims | Honoured — no claim carries that label |
| No source/test/catalog/config/`lat.md` modification | Honoured — only files under `prompt_results/agent-readiness-v6/milk-component-scc-farmer/` were written |
| No subagents or nested helpers | Honoured — all work done in this session |
| `plans/` and `deferred/` not read | Honoured |
| Prior report used only as a lead | Honoured — the prior sales audit at `prompt_results/agent-sales-readiness-v2/18-milk-components-scc-farmer/` was read for finding IDs/probes only; no status was inherited |

## Evidence classes

- **source-verified** — read directly in current `src/farmbench` during this pass.
- **committed-artifact** — asserted by a committed design doc, the published reference
  artifact or the changelog, not re-derived from code.
- **historical** — a prior-report lead (including the prompt's post-remediation notes);
  never proof of current status.
- **not re-probed** — would require a run; no run was made.

## Claim ledger

| Claim | Class | How derived |
| --- | --- | --- |
| `realism_v1` and `livestockDetail: individual` are fixed per run | source-verified | `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 233), `#resolveLivestockDetail` (line 139) |
| `get_observation`/`get_herd_status` are provider-visible phase-`'*'` reads; `manage_dairy`/herd-health tools are phase-`M/A/E` livestock tools | source-verified | `registry/observe.ts:316`, `registry/foundation.ts:137`, `registry/animal-care.ts:1922`, `registry/herd-health.ts:20-166` |
| Tool registry assembles once, rejects duplicate names, filters by `availableToolsForState` | source-verified | `tools/registry.ts#TOOL_REGISTRY:844`, `#TOOL_BY_NAME:908`, `#availableToolsForState:1054`, `#exportToolSchemas:1157` |
| Dispatcher validates arguments and applies idempotency before the handler | source-verified | `runner/dispatcher.ts#invokeTool:944`, `#invokeToolCore:1084` (validation 1362); `runner/tool-validation.ts#validateToolArgs:252` |
| Provider schemas include handler keys and aliases | source-verified | `input-schema-fallbacks.ts#fallbackArgKeysFor:1401`, `registry-types.ts#TOOL_ARG_ALIASES:270`, `#normalizeToolArgKeys:354` |
| Lactation yields follow Wood's curve with 3-milking factor and missed-session debit; dry-off at 245 | source-verified | `dairy-operations.ts#dailyMilkKg:153`, `#missedMilkingFactor:168`, `#shouldDryOff:1109`; `calibrated-livestock.ts#woodLactationYieldLbPerDay:363`, `#dairyDryOffDue:451`; `livestock-tick.ts:1036-1126` |
| Night tick applies tank physics, graded dump and a posted full-dump loss | source-verified | `dairy-operations.ts#nextTankTempC:207`, `#dairyTankTick:661`, `#tankDumpNotice:693`; `livestock-tick.ts:608-650,1544-1553`; `livestock-tick-helpers.ts:536-564` |
| SCC diagnostic is paid, skill-gated, mutates herd SCC and posts a withdrawal; caller skill ignored | source-verified | `herd-health-programme.ts#runHealthDiagnostic:209-411`; `registry/herd-health.ts:69-108` (skill from `routineOperatorSkill`, `operatorSkill` echoed) |
| Collect passes persisted worker skill into component pricing | source-verified | `registry-livestock.ts:1743-1748`; `dairy-operations.ts#milkComponentPricing:1392-1434`; `workforce.ts#workerSkillFactor:1190-1209` |
| Component/SCC pricing normalizes against 1,850 c/cwt clamped 0.7..1.25 | source-verified | `dairy-operations.ts#milkSettlementMultiplier:1200-1245`, `#MILK_CLASS_III_BASE_CENTS_PER_CWT:1194`; `calibrated-livestock.ts:339-404` |
| Sale revenue uses catalog 42 c/lb, not the calibrated base | source-verified (arithmetic) | `catalog/data/products/livestock.json:67-76`; `registry-livestock-sales.ts#livestockProductBaseQuoteCents:223`, line 1242-1253 |
| 42 c/lb = 4,200 c/cwt = $42/cwt ≠ the note's $19/cwt and the 1,850 c/cwt midpoint | source-verified (arithmetic) | 1 cwt = 100 lb; `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` |
| 1.25 processor ceiling published in the gate but not applied at settlement | source-verified | `dairy-operations.ts#milkOutletBlock:962-968`; `registry-livestock-sales.ts:1249-1253` |
| 400k block vs 750k calibrated reject; penalty band mostly unreachable | source-verified | `MILK_SCC_THRESHOLDS:1141-1145`, `milkAndBlock:817-825`; `calibrated-livestock.ts:350-355,411-445` |
| Graded dump/spoilage haircuts dead on sale (gate refuses >4 °C first) | source-verified | `milkAndBlock:808-816`; `sellLivestockProduct:1022-1043` before `1257-1288`; `milkSpoilageShare:722` |
| Sale withdrawal checks all dairy herds, not source lots | source-verified | `registry-livestock-sales.ts:703-705,741-749,950-957`; `food-safety.ts#lotWithdrawalProbe:188-213` |
| Collect gates one herd's temp; sale and observation use head-weighted mean | source-verified | `registry-livestock.ts:1671,1686`; `registry-livestock-sales.ts:938`; `dairy-operations.ts#headWeightedTankTempC:488`; `observe.ts:355`, `observe-views.ts:4304,5364` |
| Tank capacity soft gate with `usedL > capacity`, no occupancy invariant | source-verified | `registry-livestock.ts:1559-1583`; `invariants-livestock.ts:103-104`; `machinery.ts:94`, `herd-state.ts:286` |
| `get_herd_status` dumpShare is `>3 ? 1 : 0` | source-verified | `registry/foundation.ts:674-677` |
| Manual `dry_off` sets 305 and zeroes productUnits without a loss | source-verified | `registry-livestock-husbandry.ts#dryOffLivestock:117-197` |
| `sell_product` vanishes with a raw milk lot and no herd | source-verified | `registry.ts#availableToolsForState:1058-1077` |
| `allowEarly` is an unadvertised, rejected handler argument | source-verified | `registry/herd-health.ts:104`; no occurrence in `input-schema-fallbacks.ts` key tables |
| `componentTest*` fields have no writer | source-verified | `grep componentTestYearIndex` — only `herd-state.ts`, `observe-views.ts`, `invariants-sensing-marketing-water.ts` |
| Fractional milk quantity rejected at sale | source-verified | `registry-livestock-sales.ts:635-638` |
| Ledger postings balance and cash is re-derived after fees | source-verified | `ledger.ts#postLedgerEntry:150-189`, `#assertLedgerBalanced:438`; `herd-health-programme.ts:396-399` |
| Committed mixed reference is unprofitable on seeds 1-3 | committed-artifact | `lat.md/validity-evidence.md#Baselines`, `docs/reference/scripted-year-baseline.json` |
| Prior MC-01/MC-02 resolved at current symbols | source-verified | `registry-livestock-sales.ts:487-515,938`; `registry-livestock.ts:1743-1748`; `dairy-operations.ts:1420-1432` |

## What was not verified

- **Runtime behaviour of every stage.** No test, dispatcher call, provider session or
  365-day run was executed. Reachability, dispatch validation, idempotency, single
  posting, terminal state and all "effective" claims are derived from code and
  invariants, not observed.
- **Economic viability of the persona.** No milk-quality fixed-seed margin exists;
  only source arithmetic and the committed mixed reference (unprofitable) are
  available.
- **Alternate outlets and other sale paths beyond `sellLivestockProduct`** — checked
  only through shared gate/engine symbols, not executed.
- **The prior audit's P1/P2/P3 probes** — treated as historical and not re-run.

## Residual risk

Highest-risk unmeasured areas for an authorized future fixed-seed run: (1) the 2.27×
milk-price authority conflict, (2) whether the unconditional 1.25 cap and graded
dump/spoilage can be reached once MF-02/MF-03 are fixed, and (3) whether a
multi-herd premium-milk farm can clear the withdrawal/tank-lineage gates and post a
single cash leg over a full season. These should be probed first; none is claimed here.
