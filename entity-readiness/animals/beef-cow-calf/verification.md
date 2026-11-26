# Verification record — beef cow-calf audit

## Authorization and boundaries

- Audited only inside `/workspace/farmer-bench`; only wrote to `entity-readiness/animals/beef-cow-calf/`.
- No changes to source, tests, catalogs, configuration or `lat.md/`.
- No `bun test`, no full check chain, no live model provider, **no fixed-seed public-dispatcher probe** (explicit operator authorization absent).
- Sibling output folders (e.g. `entity-readiness/animals/broiler/`) untouched.

## Documents read (intent / implementation map only)

- All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), with emphasis on `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `catalog*.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance*.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `invariants.md`, `scoring.md`, `simulation.md`, `state-model.md`, `error-model.md`, `architecture.md`.
- Root `README.md` and `CHANGELOG.md`.
- `plans/`, `deferred/` and prior audit folders were **not** used to establish status. Prior reports preserved no finding IDs for this entity and suggested no probes; no `historical` claim is used as evidence.

## Source-first procedure

Findings were formed from current source before consulting any post-hoc status doc. `lat_search` returned no results (semantic index unavailable), so `lat locate`/direct reads were used as permitted.

Trace chain exercised for each stage:

`TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`, core `:881`) → handler (livestock tool files) → engine mutation (`engine/livestock*.ts`, `care.ts`, `routine-husbandry.ts`, `grazing.ts`, `manure.ts`) → `runTick` (`engine/tick.ts:80`, `CANONICAL_SYSTEM_ORDER:26`) / Night passes → `buildObservation` (`engine/observe.ts:1669`) → `postLedgerEntry` (`engine/ledger.ts:132`) → `scoreFarmRun` (`engine/scoring.ts:813`) → `assertStateInvariants` (`engine/state/invariants.ts:89`).

Caller searches performed for: `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `heatFertilityFactor`, `conceptionProbability`, `giveColostrum`, `colostrumMortalityInputs`, `callVetLivestock`, `cullClassForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `predationRisk`, `checkRotation`, `grazePaddock`, `manureKg`, `process_livestock`, `parturition`, `wean`.

## Stage gate results (summary)

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable/economic |
|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | P | P | P | Partial | P | P | Unverified |
| 2 Housing/siting | P | P | P | Partial | P | P | Unverified |
| 3 Ration/nutrition | P | P | P | Partial | P | P | Unverified |
| 4 Weather/thermal | P | P | P | P (technical) | P | P | Unverified |
| 5 Health/biosecurity | P | P | P | Partial | P | P | Unverified |
| 6 Breeding/lifecycle | P | P | P | Partial | P | P | Unverified |
| 7 Daily chores | P | P | Partial | Partial | P | P | Unverified |
| 8 Products/grading | P | P | P | **FAIL** | P | P | Unverified |
| 9 Wean/sell/cull | P | P | P | **FAIL** | P | P | Unverified |
| 10 Manure | P | P | P | P | P | P | Unverified |
| 11 Death/disposal | P | P | P | Partial | P | P | Unverified |
| 12 Profit/invariants | P | P | P | Partial | P | P | **Not verifiable** |

## Confidence and evidence classes

- Every file/symbol/line reference in the stage docs and `findings-and-fixes.md` was read directly: **`source-verified`**.
- Published reference NAVs/profit flags and `lat.md` prose are explicitly labelled **`committed-artifact`**; they are not evidence of current runtime.
- No finding relies on **`runtime-probed`** or **`historical`** evidence.
- Where source arithmetic proves a boundary (e.g. 283 d < 365 d; 25 kg/head/day × 6 head × 4 ticks = 600 kg/day), it is labelled `source-verified` arithmetic, not a runtime result.

## Post-task checklist status

- No `lat.md/` file was added, edited or deleted; no `@lat:` code comment was added anywhere. The required knowledge-graph update therefore does not apply to this read-only audit.
- `lat check` was invoked twice via the provided tool and returned only `Check failed` with no diagnostics. The `lat` CLI is not present on `PATH` (`lat: command not found`), so the failure could not be triaged from this workspace. It is recorded here as a pre-existing tooling/environment condition, not as a change introduced by this audit. No check-chain, test or provider command was run (per the audit contract).

## Open items requiring authorization

1. Fixed-seed (seed 3) public-dispatcher cow-calf season, once with and once without the proposed fixes, to establish actual NAV/cash and determinism.
2. Runtime confirmation of the BC-01 early-calf mint and BC-02 forged-wean mint on a cloned run (do **not** execute against production state).
3. Re-check economic viability of a 6–40 head herd with real hay/mineral/water/vet costs after the grade and growth fixes land.
