# Grain header (20 ft) — entity readiness (re-audit against current source)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional. Mount/scope/switch, priced mismatch, storm/cold damage, source-owned capacity and condition-driven sale are live. Four source-verified gaps remain (three Medium, one Low); the 8 kph rating is now catalog-published.**
- **Economic viability: Not verifiable by source-only audit. No fixed-seed 365-day dispatcher run was executed.**

## Identity re-derived from current source

- id `grain_header_20ft`, name `Grain header (20 ft)`, kind `header`, mount `combine`, 6.1 m, `working_speed_kph: 8`, purchase 2,800,000¢, used/replacement 1,470,000¢, lease 63,000¢/month, lead 7 days, scope soybean/winter_wheat/oats/barley/canola/dry_bean.
- Starting fleet: condition 60, resale anchor 800,000¢ (`catalog/data/equipment.json`).
- Literals match the prompt; all files are source-verified at re-audit time.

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

Top findings: **GH-01** [Medium]; **GH-03** [Medium]; **GH-04** [Medium].

## Now-fixed items (verified resolved in current source)

- **Lodging pre-commit alert (resolved).** `engine/observe-alerts.ts:1081-1104` emits `crop:lodging:<field>` before commitment when weather-derived lodging ≥30. Only the persisted-stand-condition half of the old finding remains. source-verified.
- Re-confirmed live: combine-only mount and crop scope (`engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`), ~1 h header switch (`HEADER_SWITCH_HOURS`), priced mismatch branch (`engine/harvest.ts#headerMismatchOutcome:347`), storm/cold damage with live callers (`engine/infrastructure-assets.ts#applyMachineStormDamage`, `engine/machinery-system.ts#applyMachineColdExposure`), source-owned work-order capacity (`tools/registry-work-orders.ts:736-744`) and distinct catalog entry with a persisted condition-60 / resale anchor. source-verified.
- **8 kph catalog publication (resolved).** `catalog/data/equipment.json` now sets `working_speed_kph: 8` on both `grain_header_20ft` and `corn_header_8row`; the `registry-work-orders.ts:736-744` fallback to `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` is no longer the only speed source. The stale GH-02/CH-02 claim is withdrawn. source-verified.

## Re-audit notes

- Every prior finding was re-verified against current `src/`; resolved claims were moved to the now-fixed list and are not counted as active.
- Stale deliverable content in this folder was fully replaced; no source, test, config, `lat.md/`, prompt or golden artifact was modified.
- Dispatcher behavior, multi-season persistence and economics are not claimed as runtime-probed.
