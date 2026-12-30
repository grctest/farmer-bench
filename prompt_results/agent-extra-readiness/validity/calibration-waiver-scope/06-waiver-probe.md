# 06 — Waiver probe

**Loop stage:** attach an out-of-range and a wrong-`sourceVersion` review; does the band still pass?

## Agent path: dead end

There is no tool to attach a deviation review. `listTools()` returns 526 tools and none accepts or reads a calibration deviation review (see `01-orientation.md`). An agent trying to "attach" a review has no reachable action; the review table is the compile-time constant `CALIBRATION_DEVIATION_REVIEWS`.

## Gate-level probe (as an operator/author, not the farmer)

The probe harness (`/tmp/probe-calibration-waiver-scope.ts`) exercised the exported functions directly, mirroring what an attempted bad attachment would do:

| Attempt | `deviationReviewFor` | Acceptance gate | V8 gate |
|---|---|---|---|
| valid `soil-ph-optimum` review | accept | `ok: true`, status `documented` | (baseline) |
| out-of-range (observed 5.5 vs review 5.7–5.9) | `null` | `ok: false` | band is out of band |
| wrong `sourceVersion` (`packet-v0`) | `null` | `ok: false` | rejected as unreviewed |
| expired (`expiresOn 2026-01-01`) | `null` | `ok: false` | rejected |
| missing range metadata | `null` | `ok: false` | rejected |
| forged `waived: true` on `waterlogging-onset` (no review exists) | `null` | — | `pass: false` unchanged: `open acceptance blockers: waterlogging-onset,...; outside calibration bands: flowering-heat-onset` |
| forged expired waiver on `soil-ph-optimum` (`asOf 2028-01-01`) | `null` | — | `pass: false`; `outside calibration bands: soil-ph-optimum,flowering-heat-onset` |

Note: the V8 gate re-derives everything from the metric plus the constant review table; the `waived` boolean is never trusted on its own (`gates.ts#waiverAccepted`).

## Verdict for this stage

**Scope enforcement holds; the "attach" operation does not exist on the agent surface.** A band cannot be kept green by an out-of-range or wrong-version review. No defect found in the guard itself.

## Evidence

- `runtime-probed`: probe script output (table above).
- `source-verified`: `gates.ts#waiverAccepted` (1151), `calibration.ts#deviationReviewFor` (1609).
- `doc-verified`: `lat.md/validity.md#Calibration and performance`.
