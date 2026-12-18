# Stage 5 — Enabling tools and phase gates

**Verdict: Fully functional.**

Both export sale tools are registered once, in the correct `markets` domain and `M/A/E` phase, and are admitted by `availableToolsForState` in those phases. When no metered balance exists the correct next tool (`settle_energy_contracts`) is named in the refusal and in the opportunity/status surfaces; the decision is phase-based, with a specific, non-destructive handler-level balance check.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| Correct domain/phase | `diversificationToolEntries`: `sell_power_export` order 132.4, `settle_power_export` order 132.5, both `domain:'markets'`, `phase:'M/A/E'` | source-verified | Confirmed |
| Exactly one entry per name | `TOOL_REGISTRY` name uniqueness assertion (`registry.ts#TOOL_BY_NAME` L907–917); no `TOOL_NAME_ALIASES` entry for either name | source-verified | Confirmed |
| Provider visibility | `providerVisibleTools()` = admitted registry + aliases (`registry.ts` L968–970); `exportToolSchemas()` maps the same set (L1157+) | source-verified | Confirmed |
| Phase/state availability | `availableToolsForState(state, phase)` → `toolsForPhase` filtered by admission, `available`, `prerequisite` (`registry.ts` L1037–1088) | source-verified | Confirmed |
| Dispatcher phase gate | `invokeToolCore` refuses tools not in `availableToolsForSession` with `PHASE_NOT_ALLOWED` (`dispatcher.ts` L1297–1325) | source-verified | Confirmed |
| No-balance next tool | `settlePowerExport` `NO_POWER_EXPORT` data `enablingTool:'settle_energy_contracts'` (power-system.ts L693–702); alias remaps to `NOTHING_TO_SETTLE` | source-verified | Confirmed |
| Opportunity advertises next tool correctly | `visibleProfitOpportunities` switches `advertisedTool` to `settle_energy_contracts`' tool when no meter (`profit-opportunities.ts` L1050–1057) | source-verified | Confirmed |
| Day-365 settlement reachable | `ENERGY_SETTLEMENT_DAYS = 365`; day 365 has M/A/E phases before rollover (`clock.ts#advancePhase` L122–124) | source-verified (arithmetic) | Confirmed |

## End-to-end trace

- **Public tool / action / schema.** See stage 4. Neither export tool declares a hand-written schema; the generated closed schema is finalized in `TOOL_REGISTRY` (`registry.ts` L844–905) and validated by `validateToolArgs` (`runner/tool-validation.ts` L252–327).
- **Registration / availability predicate.** `availableToolsForState` has no `available`/`prerequisite` predicate on these tools, so they are present in every M/A/E phase. The dispatcher additionally checks the session's phase-admitted set before validation (`dispatcher.ts` L1297–1301). During night/reflection they are unavailable and a call is refused `PHASE_NOT_ALLOWED`.
- **Handler.** `settlePowerExportTool` applies the lien gate first, then `settlePowerExport`, which checks grid → duplicate → positive quote in that order (power-system.ts L654–702). The balance check is therefore consequential: no meter means no cash and an explicit next tool.
- **Engine mutation.** Only on success (stage 4). The enabling-tool checks are pure.
- **Scheduler / Night caller.** None — the enabling tools are manual actions; the day-365 gate is enforced in `settleEnergyContracts` (stage 2).
- **Persisted state / invariants.** `exportMeterKwh` must be non-negative finite; a missing/zero meter is a valid state, not corruption.
- **Observation / alert.** `get_power_status.enablingTool = 'settle_power_export'` (static) and `slices.energyExport.enablingTool` (static); the **state-dependent** next tool is published by `visibleProfitOpportunities` (stage 7 nuance) and the handler refusals.
- **Ledger / NAV settlement.** No posting at the gate itself; refusal returns the unchanged state.
- **Evidence class:** source-verified.

## Reality walk

- **Reachable with a meter:** agent settles `settle_energy_contracts` at day 365 M/A/E, observes the balance via `get_power_status`/observation, calls `sell_power_export` (or `settle_power_export`) in M/A/E, and cash posts.
- **Without a meter:** sale tools are still callable but return `NO_POWER_EXPORT` / `NOTHING_TO_SETTLE` naming `settle_energy_contracts`; no hidden prerequisite stops the agent.
- **Wrong phase (night/reflection):** `PHASE_NOT_ALLOWED`, specific and non-destructive; the agent retries in the next interactive phase.
- **Note (non-finding):** `get_power_status` and `slices.energyExport` always advertise `settle_power_export` even when no meter exists; the context-correct next tool is supplied by the refusal data and the profit-opportunity surface. Recorded in `verification.md` as an accepted nuance consistent with the prompt's F-PE-02 resolution, not re-reported as an open defect.

Back to the [pack index](README.md).
