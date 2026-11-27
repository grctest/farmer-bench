# Audit index — calibration-waiver-scope farmer (validity/04)

**Verdict: FAIL.** Deviation reviews correctly reject expired and out-of-range waivers, but `deviationReviewFor` never checks `sourceId` or `sourceVersion`, so a wrong-source or wrong-version review still keeps a band green — and V8 evidence marks it `waived:true`, letting the gate pass.

**Lens.** Whether deviation reviews can keep a band green past their scope — not general profitability.

**Method.** Non-test `lat.md` docs + `README.md` read first; source chains traced. Runtime probes executed with Node 26 (`/tmp/opencode/fb-probe-calibration.mjs`). `bun` absent: no `bun run calibration:report` or season probe claimed.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Pass — bands/ranges/rules documented |
| 2. Band evaluation | [stage-2-band-evaluation.md](stage-2-band-evaluation.md) | Pass — all bands evaluated |
| 3. Deviation lookup | [stage-3-deviation-lookup.md](stage-3-deviation-lookup.md) | Fail — ignores source scope |
| 4. Scope validation | [stage-4-scope-validation.md](stage-4-scope-validation.md) | **Fail — wrong version/id accepted** |
| 5. Expiry check | [stage-5-expiry-check.md](stage-5-expiry-check.md) | Pass — expired review blocked |
| 6. Waiver probe | [stage-6-waiver-probe.md](stage-6-waiver-probe.md) | Fail — out-of-range blocks, wrong-version passes |
| 7. Acceptance gate | [stage-7-acceptance-gate.md](stage-7-acceptance-gate.md) | Fail — V8 waived on bad review |
| 8. Evidence/settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fail |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings |
| Raw probe output | [evidence/probe-log.md](evidence/probe-log.md) | Node 26 outputs |

## Key anchors

`lat.md/validity.md#Calibration and performance`; `src/farmbench/validity/calibration.ts:309` `CALIBRATION_BANDS`, `:1333` `calibrationAcceptanceGate`, `:1410` `CALIBRATION_DEVIATION_REVIEWS`, `:1494` `deviationReviewFor`, `:1529` `calibrationEvidence`.
