# Findings and fixes — precision-agronomy farmer (v6)

Source-only audit; findings re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are pending unless visible in the current tree.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| PRC-01 | Medium | 4 | The registry handler for `apply_imagery_prescription` returns only `{ orderId }` on rejection, discarding the engine's `NO_MANAGEMENT_ZONES` enabling payload that names `soil_test` with `samplingMode:precision_grid`. | `src/farmbench/tools/registry/imagery.ts:63-69`; `src/farmbench/engine/imagery.ts#applyImageryPrescription` (253) | Forward `result.enablingTool` and rejection data in the failure envelope, as other handlers do. | Reject without zones: result names `soil_test`/`precision_grid`. | Success path unchanged: per-zone multipliers persist. | A15 |
| PRC-02 | Medium | 1/2 | `validateToolReference` and `registeredToolNames` in the new integrity module have no callers; only `parseToolReference` is used by `noticeEnablingTool`, so enabling-tool names are never checked against the live registry. | `src/farmbench/engine/enabling-tool-integrity.ts:58-91`; `src/farmbench/engine/observe-alerts.ts:1463-1467` | Wire `validateToolReference(..., registeredToolNames(providerVisibleTools()))` into `noticeEnablingTool` and drop/flag unknown references; or remove the dead helpers. | Unknown enabling tool is replaced or logged before publication. | Known enabling tool is published unchanged. | A15 |
| PRC-03 | High | 7 | No information-pure profitable reference exists; committed whole-farm artifacts report a seed-1 loss, and shared value defects distort any ROI claim. | `README.md`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a sanctioned information-driven driver/reference with sensor, subscription, imagery, trial and scouting costs disclosed; keep flags tied to recomputed profit. | Information-driven driver reaches terminal state with a disclosed ROI. | Inflated NAV from free feed value fails the reference check. | — |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.
