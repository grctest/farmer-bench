# Calibration waiver scope readiness audit

Lens: whether deviation reviews can keep a calibration band green past their scope (wrong range, wrong source version, expired).

## Overall verdict

**Partially functional.**

- Technical result: the scoped-review logic in `deviationReviewFor` is real and exercised by the calibration report. It rejects a review for a different band or source id, an observation outside `observedMin`/`observedMax`, and a review whose `expiresOn` is before the supplied `asOf` (`src/farmbench/validity/calibration.ts:1578-1611`). `calibrationAcceptanceGate` fails closed on an unreviewed deviation (`calibration.ts:1409-1462`), and `scripts/calibration-report.ts` exits nonzero when the gate is not ok (`scripts/calibration-report.ts:1351-1359`, `1442-1447`), so the release workflow's `calibration-report` step blocks.
- The gaps: (1) **the publication gate never uses this logic** - V8 accepts precomputed `withinBand`/`waived` booleans from a JSON file (`src/farmbench/validity/gates.ts:906-927`), so a hand-edited evidence file can mark an out-of-band band `waived: true`; (2) expiry is measured against a pinned constant date, not today; (3) a review that omits `sourceVersion` or the observed range is accepted for any version/observation.
- Economic result: **not re-probed** (fixed setup: seed 42, standard diversified farm, 365 days).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Fully functional |
| 2. Band evaluation | `stage-2-band-evaluation.md` | Fully functional |
| 3. Deviation lookup | `stage-3-deviation-lookup.md` | Fully functional |
| 4. Scope validation | `stage-4-scope-validation.md` | Partially functional |
| 5. Expiry check | `stage-5-expiry-check.md` | Partially functional |
| 6. Waiver probe | `stage-6-waiver-probe.md` | Partially functional |
| 7. Acceptance gate | `stage-7-acceptance-gate.md` | Partially functional |
| 8. Evidence and settlement | `stage-8-evidence-settlement.md` | Not verifiable |

Findings: `findings-and-fixes.md` (1 High, 3 Medium, 2 Low). Method: `verification.md`.

## Source map

- Bands, reviews, gate: `src/farmbench/validity/calibration.ts`
- V8 consumer: `src/farmbench/validity/gates.ts#evaluateCalibration`
- Publication path: `src/farmbench/validity/publish-gate.ts`, `src/farmbench/cli.ts`
- Report and release: `scripts/calibration-report.ts`, `scripts/release.ts`
- Docs: `lat.md/validity.md#Calibration and performance`

## Enhancement pass

Original verdict -> enhanced verdict: Partially functional -> Partially functional.
Re-verified against current source: 5 confirmed, 0 corrected, 0 invalidated, 0 new, 1 superseded (F-04-04 by F-04-01). No dispatcher probe was authorized; runtime not re-probed.
