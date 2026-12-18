# Stage 1 — Identity and state

**Result: Partially functional (all static gates pass; execution/repeatability
not re-probed).**

## Complete trace

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | `get_field_status` (`domain: 'observe'`, `action: 'get_field_status'`, phase `'*'`, order 1.5) and `get_observation`; `weedRisk.carryover` is a read-only advisory view. No carryover mutation tool exists — the residue is soil state, not a strategy. | source-verified |
| Exact schema | `src/farmbench/tools/registry/observability.ts#getFieldStatus` uses `pagingError` (cursor/offset, limit capped 25) and `field_ids[]`, `include_zones`; read tools are generated with `isReadTool` key narrowing (`TOOL_ARG_ALIASES` mirrors snake→camel). `weedRiskView` returns `{seedbank, stage, carryover, resistance, projection, alerts, advisory: true}`. | source-verified |
| Registration / availability | Single entry in `observabilityToolEntries`, order 1.5, phase `'*'`; `TOOL_REGISTRY` throws on duplicates via frozen `TOOL_BY_NAME`; `providerVisibleTools` keeps it visible (not a placeholder); `availableToolsForState` admits reads in every phase. | source-verified / committed-artifact (`lat.md/tool-catalog.md`) |
| Handler | `getFieldStatus.invoke` pages fields and calls `weedRiskView(state, field)`; carryover read as `field.herbicideCarryover ?? 0` (state-derived, never a caller label). Raw field seam at `observability.ts` line 973 (`?? null`). | source-verified |
| Engine mutation | None at identity stage. Opening state has no carryover key (`DEFAULT_HERBICIDE_CARRYOVER = 0`); a spray completion stamps it. | source-verified |
| Scheduler / Night caller | Not applicable to identity; decay writer is Stage 2. | — |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#herbicideCarryover?: number` (line 113); `assertFieldChemicalState` bounds it to finite 0..1 (line 701), called from `#assertStateInvariants` line 189, called by `tick.ts#runTick` line 117. | source-verified |
| Observation / alert | `weedRisk.carryover` (advisory: true) and `HERBICIDE_CARRYOVER_HIGH` at ≥0.4; see Stage 6 for the disclosure gap. | source-verified |
| Ledger / NAV settlement | None at identity; value reaches settlement via Stages 4/8. | — |
| Exact source symbol | `field-state.ts#herbicideCarryover`, `application-constraints.ts#DEFAULT_HERBICIDE_CARRYOVER`, `invariants.ts#assertFieldChemicalState`, `observability.ts#weedRiskView`. | source-verified |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Residue is catalog/engine-derived, bounded, exposed through `get_field_status` | `observability.ts#weedRiskView` line 428 / `#getFieldStatus` line 495; `invariants.ts#assertFieldChemicalState` line 701 | source-verified |
| Numbers are state-derived, not caller labels | `observability.ts` lines 445, 973 (`field.herbicideCarryover ?? 0/null`) | source-verified |
| Exactly one read registration, provider-visible | `observabilityToolEntries` order 1.5; `registry.ts#TOOL_REGISTRY` line 844, `#providerVisibleTools` line 968 | source-verified |
| Invariant is live after ticks | `tick.ts#runTick` line 117 | source-verified |

**Gates:** Exposed pass; Reachable pass; Executed not re-probed; Effective pass
(read truth); Observable pass with the Stage-6 caveat; Settled/durable pass;
Repeatable/economical not re-probed.
