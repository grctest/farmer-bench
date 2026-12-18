# Verification — `food_safety_residue_lab`

## Scope and evidence record

- Fixed record for any evidence used: seed `fsl-audit-2026-12-18`, ruleset `realism_v1` (difficulty `standard`, `livestock.detail = individual` per `src/farmbench/engine/run-config.ts:233-235`), opening scenario `default home-place farm`, horizon 365 days / 1,460 ticks.
- **Runtime not re-probed.** No fixed-seed dispatcher probe (no operator authorization), no `bun test`, no full check chain, no live model provider, no test harness of any kind. No source, test, catalog, config or `lat.md` file was modified.
- Evidence classes used: **source-verified** (current file/symbol read this session), **committed-artifact** (prior report in this folder; historical lead only), **historical** (prompt's post-remediation note), **runtime-probed** (none).
- Design docs read first: all non-test `lat.md/*.md` (focus: `compliance-trade`, `provenance-integrity`, `livestock`, `livestock-systems`, `marketing-channels`, `finance`, `finance-night`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `scheduler`, `scoring`, `invariants`) plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Prompt anchor resolution (all source-verified against the current tree)

| Prompt anchor | Current location / status |
|---|---|
| `food-safety.ts#residueTestRequired` | `src/farmbench/engine/food-safety.ts:47` — exported, single static product authority |
| `food-safety.ts#residueTestOutcome` | `:252` — exported; persisted-result replay at `:263`; withdrawal risk `:273-275` |
| `food-safety.ts#traceabilityComplete` | `:432` — exported; shared gate `:892` |
| `food-safety.ts#apiarySaleBlocked` | `:1024` — exported; flag/clock truth at `:1011-1039` |
| `food-safety.ts#matchingWithdrawalActive` | `:97` — exported; live callers in `registry-livestock-sales.ts:777`, `markets.ts:1049`, `w3-read-tools.ts:468`, `value-added-processing.ts:502/656/941` — **not** in the lab tool (FSL-04) |
| `food-safety.ts#RESIDUE_TEST_FEE_CENTS` / `#RESIDUE_TEST_FINE_CENTS` | `:239` = 1,500; `:231` = 30,000 |
| `registry.ts#exportToolSchemas` | `src/farmbench/tools/registry.ts:1157` — projects `providerVisibleTools()` (`:968`) |
| `registry.ts#availableToolsForState` | `:1054` — phase/domain/state admission |
| `observe.ts#buildObservation` | `src/farmbench/engine/observe.ts` — herd withdrawal detail at `:1499-1558`, lot residue readout at `:3590-3592` |
| `tick.ts#runTick` | `src/farmbench/engine/tick.ts:83` — `assertSummaryInvariants` (`:109`) and `assertStateInvariants` (`:117`) |
| `ledger.ts#postLedgerEntry` | `src/farmbench/engine/ledger.ts:150`; `payOrAccrue` at `:373` (unused by residue fine) |
| `scoring.ts#scoreFarmRun` | `src/farmbench/engine/scoring.ts:1291`; residue NAV bucket `:557-561, 712-742` |
| `state/invariants.ts#assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` hub; residue result validation `:473-508`; fine marker validation `invariants-extra.ts:3187-3194` |

## Caller trace (source-verified)

`TOOL_REGISTRY` (`registry.ts:154` one spread of `foodSafetyResidueLabToolEntries`) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher `invokeToolCore` + `normalizeToolArgKeys` + `validateToolArgs` → `runResidueTest`/`cancelResidueTest`/`clearHoneyResidue` (`food-safety-residue-lab.ts:207/410/459`) → `residueLabGate` → `residueTestOutcome`/`withPersistedResidueResults` + `postLedgerEntry` → `inventory[].residueTestResult` + `marketSalePaths.residueFinePosted` → `lotConsumptionBlock`/`residueTestAcrossLots`/`apiarySaleBlocked` at every sale outlet → `get_residue_status`/`get_food_safety_status` → `environmentalQualityBreakdown`/`scoreFarmRun` → `assertStateInvariants` on `runTick` and persisted reads.

Search for callers of every named helper found: `matchingWithdrawalActive` has live sale/status callers but **not** the lab tool; `disposeRefusedLot` has live wrappers but its precondition excludes residue-failed lots; `payOrAccrue` is used elsewhere in finance but not by either residue-fine post; `recordViolationReputation` exists but is not called by the lab failure path. These three "missing edge" facts are the core of FSL-01/03/06.

## What was checked and what was not

- Checked: schema parity and alias/echo policy, duplicate registration (`TOOL_BY_NAME` throws), phase/domain availability, handler→engine mutation, sale-gate parity across outlets, integer-cent arithmetic, idempotency keys, NAV bucket, invariant validation, tick cadence, year-boundary persistence (no rollover deletion of residue fields).
- Not checked (runtime): a fixed-seed 365-day dispatcher run, actual draw outcomes, cash/NAV deltas at a terminal state, and a second-season replay. Source-derived arithmetic establishes only the structural gaps in FSL-01/03/04; it does not prove any runtime success or profit.

## Prior report handling

The existing files in this folder were read as a **committed-artifact / historical lead only**. Their shallow stage "Pass" verdicts were re-derived from current source rather than adopted. The prior FSL-A1 finding is retained as FSL-05; the prompt's own "post-remediation" claims were checked and are reported in `findings-and-fixes.md#Resolved since prior audit` (H-1 not reproduced; LAB-01 literal form resolved; outlet-live-caller claim confirmed; LAB-02/03 still open).

## Not run

`bun test`, the full check chain, any CI/test harness, a fixed-seed dispatcher probe, and any live model provider. No runtime result is claimed.
