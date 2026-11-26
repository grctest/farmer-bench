# Stage 12 — Profit, invariants and repeatability

Verdict: **Partially functional.** State, lots and receivables survive ticks and the year boundary under the canonical invariant gate; a second storage cycle is mechanically possible. No root-specific fixed-seed 365-day profitability evidence is committed and no runtime probe was run, so economics are not verifiable.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `runTick` advances systems then asserts invariants | `src/farmbench/engine/tick.ts:80,103`; `CANONICAL_SYSTEM_ORDER:26` | source-verified |
| Persisted reads re-assert invariants | `src/farmbench/engine/facade.ts:187,247,309` | source-verified |
| Root lots/value/quality are plain persisted fields that survive serialization | `src/farmbench/engine/state/storage-state.ts:27-78` | source-verified |
| Base costs post once: build ledger, bin prep, repair, dryer/freight via sale | `tools/registry/operations.ts:423-437`; `tools/registry/storage.ts:301-317`; `machinery-repair.ts:370-392` | source-verified |
| NAV includes cellar basis/write-down, inventory and receivables | `src/farmbench/engine/scoring.ts:259-281,452-488` | source-verified |
| Reference baseline is seed-specific and non-root (scripted corn/soybean rotation) | `README.md:3-5`; prior audit `agent-readiness-v4/root-crop-storage-farmer/findings-and-fixes.md:15-19` | committed-artifact + historical |
| Published profitability flags are checked bidirectionally; seed 1 unprofitable, seeds 2–3 profitable | `lat.md/agent-readiness.md:83`; `lat.md/remediation-state.md:33` | committed-artifact |
| No root-specific 365-day baseline committed | prior audit residual (historical); no new artifact produced (no runtime authorized) | source-verified + historical |

## Full trace

- **Public tool / action + exact schema.** Full season path: `build_root_storage` → `store_root_crop` → (Night decay) → `get_structure_status`/`get_storage_status` → `maintain/repair_structure` → `sell_spot`. Schema gaps at build/repair are recorded in stages 1 and 7.
- **Registration / availability predicate.** `TOOL_REGISTRY` (`registry.ts:380`), phase gating (`registry.ts:452-468`), `availableToolsForState` (`:498-517`), dispatcher use (`runner/dispatcher.ts:481`).
- **Handler / engine mutation / Night.** Mutations traced in stages 1–10. Night decay writers: `agronomy.ts:1363-1366`, `market-system.ts:254-377`. Storm/flood: `events.ts:608-636`.
- **Scheduler / Night caller.** `runTick` (`tick.ts:80`) canonical order; 1460 ticks per 365-day year (`lat.md/simulation.md`).
- **Persisted state + invariants.** `assertStateInvariants` hub (`invariants.ts`) including structure-id uniqueness (`:803`), storage assignments (`:371-440`), cash/ledger reconciliation, and safe-integer checks; re-run at tick and persisted read.
- **Observation / alert.** `buildObservation` (`engine/observe.ts`) with `StorageObservation` (`observe-views.ts:282-330`); alerts from `observe-alerts.ts#noticeEnablingTool`.
- **Ledger / NAV settlement.** Build/prep/repair/sale post once; `scoreFarmRun`/`computeDetailedNav` (`scoring.ts`) fold cash, inventory, structures, receivables and quality write-downs. Holding-basis attempts post no terminal settlement (`lat.md/scoring.md:19`).
- **Exact source symbols.** `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/state/invariants.ts#assertStateInvariants`; `engine/facade.ts#endPhase`; `engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`; `runner/dispatcher.ts#invokeTool`.

## Gaps

- **RSC-02/RSC-03/RSC-06 (High):** caller-chosen build cost, dual ID spaces and double nightly shrink prevent a clean cost reconciliation for a root-only year.
- **NEW-5 (Medium, preserved from v3/v4):** no root rotation or root-specific three-seed baseline; the published reference is not root-storage profitability evidence. Fix requires external calibration, not an arbitrary constant.
- **RSC-04/RSC-05 (High):** settings and failed-cellar condition do not affect decay, so "careful vs neglectful root storage" is not fully separable in the score.
- **No runtime-probed claim:** no dispatcher/CLI run, no `bun test`, no full check chain, no live provider.
