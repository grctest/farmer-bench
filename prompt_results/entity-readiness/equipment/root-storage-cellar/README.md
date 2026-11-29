# Root storage cellar — entity readiness (re-audit against current source)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional. Root occupancy/capacity helpers, configure and store tools, cure outcomes and repair are live. Four source-verified gaps remain (three Medium, one Low).**
- **Economic viability: Not verifiable by source-only audit. No fixed-seed 365-day dispatcher run was executed.**

## Identity re-derived from current source

- Root structures are `ROOT-STORAGE-n` / `ROOT-STORE-n` from `engine/storage-logistics.ts#nextRootStructureId`.
- `build_root_storage` (`tools/registry/operations.ts:494`) creates them; `configure_root_store` (`tools/registry/storage.ts:2272`) sets the holding profile.
- Cure grade from `engine/crop-quality.ts#potatoCureOutcome:123` and `#rootHoldingWindowStatus:353`.

## Stage index

| Stage | File | Gate summary | Evidence |
|---|---|---|---|
| 1. Identity, catalog and acquisition | `stage-1-identity-catalog-acquisition.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 2. Capability and compatibility | `stage-2-capability-compatibility.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 3. Best and worst conditions | `stage-3-best-worst-conditions.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 4. Settings and calibration | `stage-4-settings-calibration.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 5. Operation and capacity | `stage-5-operation-capacity.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 6. Wear, service and breakdown | `stage-6-wear-service-breakdown.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 7. Repair and parts | `stage-7-repair-parts.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 8. Winter, cold and storm exposure | `stage-8-winter-storm.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 9. Interaction with crops, livestock and storage | `stage-9-crops-storage.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 10. Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 11. Failure modes and recovery | `stage-11-failure-recovery.md` | Exposed/Reachable/Executed assessed from source; settlement pass; runtime not probed | source-verified; runtime not probed |
| 12. Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Not re-probed (no dispatcher run) | source-verified; runtime not probed |

## Findings summary

4 active findings: Critical 0 · High 0 · Medium 3 · Low 1.

Top findings: **RC-01** [Medium]; **RC-03** [Medium]; **RC-04** [Medium].

## Now-fixed items (verified resolved in current source)

- The stale 'absent root helpers' claim is resolved: `rootQuantityCwt` (`engine/storage-logistics.ts:79`), `rootOccupancyCwt` (`:190`) and `storageOverflowBu` (`:546`) have live callers in `tools/registry/storage.ts:171,354` and `engine/observe-views-slices.ts:94-99`. source-verified.

## Re-audit notes

- Every prior finding was re-verified against current `src/`; resolved claims were moved to the now-fixed list and are not counted as active.
- Stale deliverable content in this folder was fully replaced; no source, test, config, `lat.md/`, prompt or golden artifact was modified.
- Dispatcher behavior, multi-season persistence and economics are not claimed as runtime-probed.
