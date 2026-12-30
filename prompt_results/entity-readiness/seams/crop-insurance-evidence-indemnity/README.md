# Crop-insurance evidence-to-indemnity seam — audit report

Source-first re-derivation for `prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`. Re-derived from the current tree on 2026-12-29.

## Verdict

**Partially functional** — the public surface, persisted-policy pricing, state-derived evidence, readiness gate and one-shot day-365 posting trace end-to-end in source, but the dedupe stage is broken on the standard (zoned) opening and the prevented-planting settlement does not re-check coverage void.

- Technical support: **Partially functional.** All 8 cited source anchors resolve and the chain is wired (tool → handler → engine mutation → Night caller → observation → ledger/NAV). Confirmed defects: zoned planting/harvest bypasses the prevented-planting encumbrance gate (Critical, double pay); prevented-planting settlement skips coverage-void and policy-status re-checks (High); `preventedPlantingAcresBlock` ignores `yearIndex` and zone-level stands (Medium); two recovery-disclosure gaps (Low).
- Economic result: **Not re-probed.** No fixed-seed dispatcher probe was run in this pass, so all results are source-derived and no runtime payout is claimed.

## Fixed scenario (recorded, not executed in this pass)

- Seed: `farmbench-cie-01` (fixed; no claim about seed-1 profitability)
- Ruleset: `realism_v1`
- Opening: default `standard` from `buildStartingState` (every opening field carries a two-strip zone layout via `attachRealismZonesToField`)
- Horizon: 365 days, 4 phases/day (1,460 ticks)

## Evidence classes

This pass makes `source-verified` claims only. `committed-artifact`, `runtime-probed` and `historical` classes are named where prior reports or committed artefacts exist, but none is used to establish current status.

## Status by stage

| Stage | Status | Class | Summary |
|---|---|---|---|
| 1. Policy authority | Fully functional (source) | source-verified | APH, coverage, premium and price come from persisted policy + RMA catalog; caller overrides are ignored |
| 2. Evidence | Fully functional (source) | source-verified | `claimDocumentsFiledForCrop` reads filed state; `report_crop_loss` refuses `MISSING_DOCUMENT` |
| 3. Readiness | Partially functional (source) | source-verified | Gate and denial notices exist; `get_insurance_status` does not publish derived readiness |
| 4. Payment | Fully functional (source) | source-verified | `indemnityCentsFromPolicy` posts once on day 365 with `settledYear`/`settledCents` |
| 5. Dedupe | Partially functional (source) | source-verified | No shared claim identity; PP encumbrance bypassed on zoned fields; PP settlement skips coverage void |

## Findings (ranked)

- CIE-04 — Critical — zoned planting/harvest bypass the prevented-planting encumbrance gate → double indemnity
- CIE-05 — High — `settleDuePreventedPlanting` ignores coverage void and policy status
- CIE-06 — Medium — `preventedPlantingAcresBlock` ignores `yearIndex` and zone-level stands
- CIE-07 — Low — `report_crop_loss` `MISSING_DOCUMENT` omits the enabling tool
- CIE-08 — Low — `get_insurance_status` does not publish claim readiness / denial reason

Resolved and not re-reported: CIE-01/CIE-02 (state-derived evidence + invariant check), CIE-03 (persisted-policy indemnity).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-policy-authority.md](stage-1-policy-authority.md)
- [stage-2-evidence.md](stage-2-evidence.md)
- [stage-3-readiness.md](stage-3-readiness.md)
- [stage-4-payment.md](stage-4-payment.md)
- [stage-5-dedupe.md](stage-5-dedupe.md)

## Method

- Source-first: all anchors re-read from `src/` before consulting prior reports; prior reports were used only to preserve finding IDs (CIE-01…03).
- Every `src/...ts#symbol` and `lat.md` anchor cited by the prompt was resolved against the current tree (see [verification.md](verification.md)).
- No `bun test`, full check chain, live provider or dispatcher probe was run.
