# Verification record — dead-stock and disposal farmer (v6 re-audit)

## Operator constraints honored

- No `bun test`, npm test, test harness, CI check or live model/provider call was executed.
- No subagents or nested helpers were spawned; all work was done in this session.
- No source, test, catalog, config or `lat.md/` file was modified. Only the ten report files in `prompt_results/agent-readiness-v6/dead-stock-disposal-farmer/` were written.
- No fixed-seed dispatcher probe was run (operator authorization withheld). **Runtime behavior was not re-probed**; every material claim below is source-verified, committed-artifact, historical or explicitly labeled.

## Documents consulted (design-map layer)

All non-test Markdown directly under `lat.md/` was enumerated; the docs most relevant to this lens were read in full: `livestock-systems.md`, `environmental-systems.md`, `livestock.md`, `finance-night.md`, `compliance-trade.md`, `community-welfare.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, plus focused reads of `scoring.md`, `lat.md/lat.md` and `provenance-integrity.md` (leads only). Root `README.md` and `CHANGELOG.md` were read. `plans/` and `deferred/` were not read, per the prompt.

## Source-first process

1. Enumerated `TOOL_REGISTRY` assembly (`tools/registry.ts#TOOL_REGISTRY:844-905`), `providerVisibleTools`/`exportToolSchemas` (`:968-973,1157-1171`), `availableToolsForState` (`:1054-1078`), schema generation (`fallbackInputSchema:435-465`, `mutationToolArgKeys:392-413`, `withRequiredArgs:738-785`), `normalizeToolArgKeys`/`TOOL_ARG_ALIASES` (`registry-types.ts`), `validateToolArgs` (`runner/tool-validation.ts`) and `invokeTool` (`runner/dispatcher.ts`).
2. Read the three disposal registries in full: `tools/registry/predation.ts`, `tools/registry/animal-care.ts` (dispose branch), `tools/registry/operations.ts` (waste tools).
3. Traced handler → engine mutation → Night caller → observation → ledger/scoring → invariants for each of the seven stages.
4. Searched callers of every named helper: `recordDisposalCareTask`, `pairedDisposalClear`, `disposalClock`, `staleDisposalClock`, `disposalCompoundCharge`, `advanceDisposalCompounding`, `disposalCompoundingPreview`, `deadStockDeadlineHours`, `deadStockCompliance`, `noticeFineCents`, `wasteDutyCostCents`, `pollutionLiabilityCents`, `pollutionRiderPremiumCents`, `sampleWasteDutiesForInspection`, `wasteInspectionOutcome`, `advanceWasteNightTick`, `advanceWasteInspectionNight`, `predationIntroductionMultiplier`.

## Caller checks (source-verified)

| Symbol | Live callers found | Result |
|---|---|---|
| `recordDisposalCareTask` / `pairedDisposalClear` | `predation.ts#chooseDisposalMethod:770`; `care.ts:724-743`; `livestock-husbandry.ts#disposalClock:1462,#staleDisposalClock:1559`; `predation.ts#uncollectedCarcassCount:195,#deadStockDisposalGate:842` | live; DS-01 resolved |
| `advanceDisposalCompounding` | `finance-system.ts#createFinanceSystem:176` → `lifecycle-night.ts#disposalCompoundingNight:42-47` | live, unconditional; no ruleset read |
| `disposalCompoundingPreview` | `tools/registry/foundation.ts:432,476` (`get_herd_status`) | live read; hard-coded deadline (DS-06) |
| `wasteInspectionOutcome` / `sampleWasteDutiesForInspection` | `waste-system.ts:710` (`advanceWasteNightTick`), `automation.ts:495` (`advanceWasteInspectionNight`) | Night-only; no read tool (DS-04) |
| `advanceWasteNightTick` | `finance/lending-night.ts#covenantsNight:168`, reached from `createFinanceSystem` | live |
| `advanceWasteInspectionNight` | `automation.ts#runNightAutomations:558`, reached from `scheduler/index.ts:2309` | live; duplicate posting path |
| `predationIntroductionMultiplier` | `livestock-tick.ts:1155` → `advanceHerdDisease` | live; method affects disease |
| `DISPOSAL_METHODS` | `predation.ts#chooseDisposalMethod`, `#predationIntroductionMultiplier` | live |

## Evidence classes used

- **source-verified** — all findings and stage traces; current checkout at the cited file/symbol.
- **committed-artifact** — `docs/reference/tools/livestock-4.json` and `livestock-8.json` (generated tool shards) were consulted only to corroborate the provider-facing property sets; they are dated evidence, not proof of today's behavior. `docs/reference/scripted-year-baseline.json` was not used as persona evidence.
- **historical** — `prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer/` (the dated F1–F19 audit) was read after source analysis, as a lead for finding IDs only. Its F1/F2/F3/F5/F6 findings were re-derived independently; resolved items were not re-reported.
- **runtime-probed** — none.

## Gate-by-gate stage result

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | n/a (reads) | partial | partial (DS-02) | n/a | yes | Partial |
| 2 Deadlines | yes | yes | yes | yes | partial (DS-06) | yes | source-arithmetic only | Partial |
| 3 Method choice | partial (DS-05) | yes (predation needs seam) | yes | partial (DS-11) | partial (DS-02) | yes | partial | Partial |
| 4 Compounding | yes (read) | yes | yes | yes | partial (no enabling tool) | yes | yes | Works, doc drift |
| 5 Pathogen risk | yes | yes | yes | yes | partial (DS-02) | yes | partial | Partial |
| 6 Inspection | partial (no preview) | partial (no waste seam) | yes | partial (DS-04) | partial | partial (duplicate notice) | not re-probed | Partial |
| 7 Profit | n/a | n/a | n/a | partial | yes | yes | not established | Partially verifiable |

## Re-audit guard confirmation

- DS-01 confirmed resolved at `care.ts#recordDisposalCareTask:746` and `predation.ts#chooseDisposalMethod:770`; not reported as open.
- DS-02 confirmed present-but-incomplete at `observe-views.ts:1615`; only the residual wrong hint is reported.
- DS-03 confirmed not reproducible: `advanceDisposalCompounding` contains no ruleset read; only comment/doc drift reported (DS-08).
- DS-04 confirmed still open at its current symbol owners (`automation.ts#advanceWasteInspectionNight`, `waste-system.ts#advanceWasteNightTick`).

## Source-only limits

A source-only audit can establish the defects and the cost arithmetic above, and can show that two Night authorities disagree. It **cannot** prove that a dispatcher path succeeds, that a fixed-seed 365-day run reaches terminal state without harness faults, or that the persona is profitable. No such claim is made here.
