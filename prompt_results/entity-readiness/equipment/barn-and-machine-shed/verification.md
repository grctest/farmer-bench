# Verification — Barn / machine shed (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

## What was verified

- Catalog identity, literals and lead for `barn` / `machine_shed` against `catalog/data/equipment.json` and `catalog/equipment.ts#parseEquipmentCatalog`.
- `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `normalizeToolArgKeys` and `invokeTool` for exposed/reachable gates.
- Each named engine helper → live caller → Night/tick → observation → ledger/scoring → invariants, including every prior finding's exact symbol and line.
- Post-invoke invariants (`runner/dispatcher.ts:1579`) and per-tick invariants (`engine/tick.ts:103`).
- `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the implementation map.

## What was NOT verified

- No fixed-seed dispatcher run: success paths, idempotency under `invokeTool` and multi-season persistence are **not runtime-probed**.
- No `bun test`, no full check chain, no live model provider.
- Economic profitability: not inferred from the scripted reference or one seed.

## Deliverable completeness

- README.md, findings-and-fixes.md, verification.md and 12 stage documents are present and rewritten against current source.
- Every open finding carries an exact file/symbol fix plus positive and negative regression scenarios (see `findings-and-fixes.md`).

## Consistency checks

- All 8 assigned folders were rewritten; no folder outside the assignment was touched.
- No source, test, config, prompt, `lat.md/` or golden/reference artifact was modified.
- Evidence labels are applied per claim; resolved findings are marked, not silently dropped.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` (structure flood authority)
- `src/farmbench/engine/machinery-system.ts#layUpCoverActive` (coverage recheck)
- Resolved-symbol check: `src/farmbench/engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD live housing caller; src/farmbench/engine/machinery-system.ts#layUpCoverActive`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
