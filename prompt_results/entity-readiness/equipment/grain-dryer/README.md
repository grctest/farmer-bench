# Grain dryer — entity readiness (re-audit against current source)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional. Batch planning, calibrated fuel, safe-moisture/equilibrium gates, mycotoxin grading and wet-holding clocks are live; the dryer is a `FarmState.dryer` seam. Five source-verified gaps remain (one High threshold mismatch, two Medium, two Low).**
- **Economic viability: Not verifiable by source-only audit. No fixed-seed 365-day dispatcher run was executed.**

## Identity re-derived from current source

- `DryerState`/`DryerAssetState` persisted at `engine/state/types.ts:445-446,533`.
- Provisional 500 bu/h and calibrated 0.018–0.022 gal/bu/point (`engine/calibrated-livestock.ts:458,478`).
- Heat-damage ceiling `MAX_DRYING_AIR_TEMP_C = 35` (`engine/drying.ts:1030`), matching the grain-handling catalog note.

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

5 active findings: Critical 0 · High 1 · Medium 2 · Low 2.

Top findings: **GD-01** [High]; **GD-02** [Medium]; **GD-05** [Medium].

## Now-fixed items (verified resolved in current source)

- The stale 'absent `estimateDrying`/`dryerBatchFuelGallons`' claim is resolved: both live at `engine/drying.ts:132,538` with callers (`tools/registry/storage.ts:1375`). source-verified.
- The stale 'buy_automation dryer-key absence is undocumented' claim is resolved at `engine/drying.ts` and `input-schema-fallbacks.json`; only the calibration-authority nuance remains (GD-03). source-verified.

## Re-audit notes

- Every prior finding was re-verified against current `src/`; resolved claims were moved to the now-fixed list and are not counted as active.
- Stale deliverable content in this folder was fully replaced; no source, test, config, `lat.md/`, prompt or golden artifact was modified.
- Dispatcher behavior, multi-season persistence and economics are not claimed as runtime-probed.
