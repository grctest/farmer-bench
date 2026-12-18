# Stage 6 — Waiver probe (re-audit)

Question: attach an out-of-range and a wrong-sourceVersion review — does the
band still pass?

**Runtime not re-probed (operator constraint).** The prompt accepts a fixed-seed
probe result or a file/symbol-level live-caller chain; this stage uses the static
form. Each case is a branch-by-branch trace of the **current**
`src/farmbench/validity/calibration.ts#deviationReviewFor`
(calibration.ts:1604–1631), not an executed output.

## Fixture

Band result (`soybean-planting-loss-late`): `id =
'soybean-planting-loss-late'`, `sourceId =
'soybean-planting-loss-late-pct-per-day'`, `observed = 0.007`,
`withinBand = false`, `disposition = 'documented'` (band 0.003–0.005, tolerance
25%, so the upper edge is 0.0055; the observation comes from
`PLANTING_SLOPES.soybean.lossPerDayLate = 0.007`,
`src/farmbench/engine/timing-curves.ts:39–62` and
`scripts/calibration-report.ts:854–857`).

`asOf = '2026-12-18'` for the trace unless stated.

## Case A — out-of-range review

Review: `{bandId: same, sourceId: same, sourceVersion: 'packet-v1',
observedMin: 0.008, observedMax: 0.009, expiresOn: '2027-12-31',
decision: 'accept'}`.

Trace in the `find` callback:

- line 1611 `bandId` equal → continue
- line 1612 `sourceId` equal → continue
- line 1613 `sourceVersion === 'packet-v1'` → continue
- lines 1616–1624: `observedMin`/`observedMax` defined, `observed = 0.007`,
  `0.007 < 0.008` → `return false`

Result: no match → `null`. `#calibrationAcceptanceGate` (line 1449) sees
`null?.decision !== 'accept'` → pushes `soybean-planting-loss-late: unreviewed
out-of-band deviation` → `ok: false`. `#calibrationEvidence` sets
`waived: false` (line 1683). V8 counts the metric as failed (gates.ts:1033–1038).
**The band does not stay green.**

## Case B — wrong-sourceVersion review

Review: same as the real committed review but `sourceVersion: 'packet-v2'`.

- lines 1611, 1612 pass
- line 1613 `'packet-v2' !== 'packet-v1'` → `return false`

Result: `null`; acceptance gate blocks; `waived: false`; V8 fails. **The band
does not stay green.**

## Case C — expired review

Review: same but `expiresOn: '2026-01-01'`.

- lines 1611–1624 pass (observed 0.007 is inside 0.0068–0.0072)
- line 1625 `'2026-01-01' < '2026-12-18'` → `return false`

Result: `null`; blocked; `waived: false`. **The band does not stay green.**

## Case D — matching accept review (control)

The committed review `{observedMin: 0.0068, observedMax: 0.0072,
expiresOn: '2027-12-31', sourceVersion: 'packet-v1', decision: 'accept'}` passes
all predicates and is returned. The acceptance gate accepts it, and
`#calibrationEvidence` publishes `{withinBand: false, waived: true,
decision: 'accept'}`.

## Case E — matching reject review

If the same scoped review had `decision: 'reject'`, `#deviationReviewFor` still
returns it, but both callers require `'accept'`, so the band is blocked. Correct
fail-closed behaviour.

## Case F — the consumer seam (the actual hole)

Take the sanitized evidence file that `--evidence-out` writes
(scripts/calibration-report.ts:1387–1407) and change one row to
`{id: 'soybean-planting-loss-late', withinBand: false, waived: true}` while
leaving the review expired or out of range. Then:

- `scripts/validity-gates.ts` parses it with
  `src/farmbench/validity/evidence.ts#parseCalibrationEvidence`
  (evidence.ts:561–603), which keeps only `id`, `withinBand` and
  `waived === true` (line 591). Re-confirmed this run.
- `src/farmbench/validity/gates.ts#evaluateCalibration` (gates.ts:1033–1041)
  sees `!withinBand && waived === true` → not `failed`, counted as `waived`.
- No verifier exists to recompute the waiver
  (`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`,
  production-verifiers.ts:137–155; `ValidityVerifiers` at gates.ts:131–162 has
  no `verifyCalibration`).

**In this case the band stays green even though the review is expired or out of
range.** This is finding F1: the scope enforcement is producer-side only.

## What works

- Every scope dimension is enforced in the producer lookup (cases A–E).
- Missing range, missing expiry, null observation and missing version all fail
  closed.

## What is broken or missing

- The V8 consumer trusts `waived` (case F) (F1).
- There is no registry validation, so a malformed review is silently dead (F7).

## How to fix

Implement the V8 calibration verifier from F1 so the gate re-runs the lookup
against the artifact date, and add the registry assertion from F5/F7.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No |
| Reachable | Producer: yes. Consumer: trusts the flag |
| Functional | Producer correct; consumer cannot distinguish a scoped waiver from a forged boolean |
