# Stage 3 — Drainage assist (Compaction and trafficability farmer)

Current-source snapshot for stage 3. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** install_tile (*, Night mutation blocked), manage_water_ops (M/A/E) outlet/block/unblock, repair_tile (M/A/E)
- **Registration / availability / phase:** Installation cost, daily drainage, blowout/repair
- **Handler → engine mutation:** infrastructure/water-ops tools → tile-drainage.ts#installTile#dailyTileDrainageMm#drainageTrafficabilityGain#applyTileBlowout#repairTileBlowout
- **Scheduler / Night caller:** agronomy-field-weather.ts:154 applies blowout Nightly and emits dated notice (CT-03 resolved)
- **Persisted state and invariants:** tile drainage state and trafficability gain persisted
- **Observation / alert:** blowout notices and enabling tool repair_tile disclosed
- **Ledger / NAV settlement:** installation/repair costs post once from state
- **Exact source symbols:** engine/tile-drainage.ts; engine/agronomy-field-weather.ts#applyTileBlowout

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single install/manage/repair registrations.
- **Reachable:** cash/field prerequisites apply.
- **Executed:** handlers mutate drainage state; Night blowout real.
- **Effective:** drainage reopens fields earlier via persisted coefficient.
- **Observable and recoverable:** blowout notice dated; repair_tile enabling tool available.
- **Settled and durable:** costs post once; invariants survive tick.
- **Repeatable and economical:** repeat wet-spell/reopen cycle; no season run.

## Findings touching this stage

- **CT-03 [RESOLVED]** blowout now produces a dated notice — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
