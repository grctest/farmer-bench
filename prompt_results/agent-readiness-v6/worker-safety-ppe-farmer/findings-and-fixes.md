# Findings and fixes — worker-safety and PPE farmer

Severity-ranked. Re-derived from current source; no fix applied; regression scenarios are **proposed**, not executed.

| ID | Severity | Stage | Grounded finding (evidence class) | Exact source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan mapping |
|---|---|---|---|---|---|---|---|---|
| WSP-5 | High (design) | 7 | No fixed-seed lane prices injury prevention; `V6_PERSONA_LENSES` has no safety/PPE entry and the committed reference leaves seed 1 unprofitable (source-verified + committed-artifact). | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1589`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | Add a lane comparing certified+PPE crew against unprotected crew on published-profitable seed 3, measuring NAV/cash with fewer injuries and no `proxy:true`. | Protected arm has higher terminal NAV and lower incidents than control. | Both arms settle identically because injuries are advisory (not current behavior, but a regression guard). | Product/external-data decision |
| WSP-7 | Low | 1,7 | No safety/PPE entry in the opportunity catalog, so no enabling opportunity points the agent at certification or PPE levers (source-verified). | `src/farmbench/engine/profit-opportunities.ts` (no safety case); `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | Add an opportunity whose prerequisites are an uncertified operator or zero PPE stock, naming `train_worker`/`buy_ppe` with a state-derived relevance score. | Observation lists a safety opportunity before a known high-heat window. | The opportunity slice never mentions safety even with zero PPE. | A-series (concurrent, pending) |
| WSP-8 | Low | 4 | Prompt-cited `advanceOwnerWellbeingTick` is absent; current owner tick is `advanceOwnerWellbeing` (source-verified). | `src/farmbench/engine/wellbeing-system.ts:71`; caller `src/farmbench/engine/labor-system.ts` | Re-point audit and documentation references to the current symbol. | Cited symbol resolves in the tree. | Audits follow a dead symbol path. | Documentation drift |

## Closed in current source

- WSP-2: `schedule_safety_inspection`/`complete_safety_inspection` registered at `src/farmbench/tools/registry/labor.ts:2083,2161`.
- WSP-4: `rollInjury` folds PPE and certification into both ergonomic and incident rolls (`src/farmbench/engine/labor-system.ts:190-220`; `safety-system.ts:24`).
- WSP-6: `get_safety_status` discloses `ppeStock`, `heatFactor`, `strainExposure`, `enablingTool` (`observe.ts:1359-1387`).
- Bin-entry parity: `bin_entry` and `manage_storage action=enter_bin` share `src/farmbench/engine/bin-entry.ts#performBinEntry`.
