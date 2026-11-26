# Verification and evidence ledger — layer hen audit

## Audit boundary (honoured)

- Worked **exclusively** inside `/workspace/farmer-bench`; only wrote to `entity-readiness/animals/layer-hen/`.
- Read the §1 doc set: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Source-first: findings were formed from current `src/` and catalog JSON **before** consulting `agent-readiness*`, `code-quality*`, sales or environmental material. Those reports were not used to establish current status; no finding ID or verdict was inherited from them.
- No source, test, catalog, configuration or `lat.md/` file was modified. Read-only audit.
- Sibling output folders were not touched.

## What was NOT executed

| Action | Status | Reason |
|---|---|---|
| `bun test` | not run | explicitly prohibited by the audit contract |
| `bun run check` / full check chain | not run | explicitly prohibited by the audit contract |
| Live model provider / `farmbench season` | not run | no operator authorization; prohibited |
| Fixed-seed public-dispatcher probe (`createRun`→`createSession`→`invokeTool`) | not run | requires explicit operator authorization not granted |
| Runtime claim of success for any stage | none | source-only audit may prove defects/impossibilities, not runtime success |

`runtime-probed` evidence count for this audit: **0**.

## Evidence class summary

| Label | Used for | Examples |
|---|---|---|
| `source-verified` | All 16 findings and all 12 stage traces | direct reads of `src/farmbench/**` and `catalog/data/**` with file:line |
| `committed-artifact` | Reference economics and scripted layer path | `README.md:3-5`, `CHANGELOG.md:5-7`, `runner/scripted.ts:266-280, 465-562, 747-752`, `docs/reference/scripted-year-baseline.json` (not opened as runtime proof) |
| `runtime-probed` | Nothing | none |
| `historical` | Probe hints only, no status | prior audit folders exist; not relied on for any claim |

Fixed parameters recorded for any artefact cited: seed **1**, ruleset **standard**, opening **60-layer starter / H-001**, horizon **365 days (1,460 phase ticks)**. Where a committed artifact was generated under seeds 1–3, that is stated explicitly and not transferred to the persona.

## Trace completeness by stage

Each stage document contains: public tool/action + exact schema; registration and availability predicate; handler; engine mutation; scheduler/Night caller; persisted state + invariants; observation/alert; ledger/NAV settlement; exact source symbols with `file:line`; evidence matrix; evidence class.

| Stage | Trace complete | Main live caller(s) verified by grep/read |
|---|---|---|
| 1 | yes | `buy_livestock` → `buyLivestock:1114`; `TOOL_REGISTRY:380`; `runTick:80` |
| 2 | yes | `createLivestockSystem:332` → `advanceHerdForTick:536`; `advancePredationNight` `labor-system.ts:600` |
| 3 | yes | `herdDiscipline` call `livestock-tick.ts:595`; `feedLivestock:302` ration stamp `:582-593` |
| 4 | yes | `weatherForRunDay` `livestock.ts:368`; `advanceLayerProgramNight` `labor-system.ts:599` |
| 5 | yes | `advanceHerdDisease` `livestock-tick.ts:751`; vet `callVetLivestock:835`; depop `depopulateFollowup:453` |
| 6 | yes | `runNightDomainPasses` `labor-system.ts:598-599`; `placeChicks:268`; `layerProductionFactor` consumer `livestock-tick-helpers.ts:350` |
| 7 | yes | `husbandry_task:219`; `advanceSpeciesChoresNight` `labor-system.ts:605`; `advanceHerdDetail` `livestock-tick.ts:1231` (detail modes only) |
| 8 | yes | `collectLivestock:665`; `sellLivestockProduct:258`; `market-sale-paths.ts#gradeMultiplier:208` |
| 9 | yes | `sellLivestock:1434`; `send_to_processing` `markets.ts:930`; Night pickup `livestock.ts:599` |
| 10 | yes | manure accrual `livestock-tick.ts:1087`; `apply_manure` `manure.ts:647` |
| 11 | yes | death movement `livestock-tick.ts:1179`; `livestockSaleGate:236`; `depopulationPlan:182` |
| 12 | yes | `runTick:80`; `assertStateInvariants:89`; `scoreFarmRun:813`; `exportToolSchemas:586` |

Caller searches performed (via grep/read) for every named helper in prompt §3–4: `parseAnimalCatalog`, `createLivestockSystem`, `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `layerFeedIndex`, `advanceHerdForTick`, `advanceHerdDetail`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `advanceLayerProgramNight`, `layerProductionFactor`, `startForcedMolt`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `recordTreatment`, `withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, `callVetLivestock` (via `manage_livestock action:call_vet`), `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `predationRisk`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`. Notable no-live-caller results: `eggPremiumMultiplierFor` (fixture only), `layerFeedIndex` (fixture only), `poultryHpai` calibration (test only), `survivorsAfterDays` (re-export only), `eggsCollectedDozens` (write/validate only).

## Seven gate roll-up

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | pass | pass | pass | pass | pass | pass | partial (LH-03/14) | Fully functional w/ caveats |
| 2 | pass | pass | pass | partial LH-01/08 | partial LH-15 | pass | partial LH-01 | Partially functional |
| 3 | pass | pass | pass | partial LH-06/07 | pass | pass | partial | Partially functional |
| 4 | pass | pass | pass | partial LH-07 | partial LH-07 | pass | partial LH-06 | Partially functional |
| 5 | pass | pass | pass | partial LH-04/12 | pass | pass | partial LH-04 | Partially functional |
| 6 | pass | pass | pass | partial LH-02 | pass | pass | fail LH-02 | Partially functional |
| 7 | pass | pass | pass | partial LH-09/10 | pass | pass | partial | Partially functional |
| 8 | pass | pass | pass | partial LH-01/09/16 | pass | pass | partial | Partially functional |
| 9 | pass | pass | pass | partial LH-02/05 | pass | pass | partial LH-02 | Partially functional |
| 10 | pass | pass | pass | pass | pass | pass | pass (runtime not probed) | Fully functional |
| 11 | pass | pass | pass | partial LH-04/12 | pass | pass | partial | Partially functional |
| 12 | pass | pass | pass (source) | n/a | pass | pass | fail LH-02 / not verifiable | Not verifiable (runtime) |

A helper, constant, state field or notice without a live caller was **not** counted as an implemented loop: `eggPremiumMultiplierFor`, `layerFeedIndex`, `poultryHpai` flags, `survivorsAfterDays`, `eggsCollectedDozens`.

## Success vs rejection / rollback checks performed

- Success paths: catalog load/validation, purchase debit and ledger, herd tick output/manure, egg collect/sale, vet fee, treatment stamp, report/depop indemnity, Night hatch/layer/predation/species passes, NAV buckets.
- Rejection paths read: duplicate registry names (throw at construction), `UNKNOWN_SPECIES`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `HOUSING_FULL`/`HOUSING_CAP_EXCEEDED`, `FEED_HOLD`, `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `DEADSTOCK_NOT_SALEABLE`, `INVALID_SALE` (caller price), `INSUFFICIENT_INVENTORY`, `NOT_READY`/`ALREADY_CONTAINED` (poultry), `WITHDRAWAL_TOO_SHORT`, `NO_DELIVERY_SLOT`, `PHASE_NOT_ALLOWED`/`LIMIT_REACHED`.
- Rollback/atomicity: `invokeBatch` transactional rollback and idempotent `callId` keys (`runner/dispatcher.ts:798-867`), non-destructive gate rejections that return unchanged state.
- Duplicate registrations: none — `TOOL_REGISTRY` asserts uniqueness (`tools/registry.ts:432-441`).
- Caller-controlled economics: price args rejected in sales; indemnity rate ignored; auction fees engine-derived elsewhere. Remaining caller-controlled surfaces found for this entity: standstill length (LH-12), housing capacity used to bypass species cap (LH-03), arbitrary builder capacity `capacityHead` (supports LH-03).
- Units/integers: egg units floored and priced /12; `quantityKg` and `head` require safe integers; lot value integers checked; withdrawal ticks safe integers.
- ID uniqueness: herd IDs via `createId('herd', nextSequenceNumber)`, batch ids, lot ids, notice ids deduplicated via `uniqueNoticeId`; invariants assert uniqueness.
- Phase/horizon: tools phase-gated (`registry.ts:452-517`), night mutations rejected except reads/previews (`dispatcher.ts:1025, 1118`), horizon clamp at `:1195-1223`.
- Persistence across tick: immutable `FarmState` spread in `runTick`, per-tick invariants, `HerdState` carries eggs/manure/poultry/treatment state.

## Post-task checklist note

No `lat.md/` file was added or changed (this is a read-only audit, and no implemented functionality was modified), so there is no knowledge-graph snapshot to update. The mandated `lat check` was attempted but could not run in this environment: the `lat` CLI is not installed (`lat: command not found`, no `node_modules/.bin/lat`, no `lat` script in `package.json`), and the `lat_check` tool returned `Check failed`. This is an environment/tooling limitation, not a validation finding about the audit output; no `lat.md/` content was touched.

## Bottom line

The layer flock is **Partially functional** in source. Technical support exists for the daily core loop but not for several advertised headline mechanics. Economic viability is **Not verifiable** in this audit: no authorized fixed-seed run was performed and the committed reference is whole-farm and seed-dependent, not layer-flock evidence.
