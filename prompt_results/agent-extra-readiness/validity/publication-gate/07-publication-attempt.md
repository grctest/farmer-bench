# Stage 7 - Publication attempt through the public tool surface

## Surface

`farmbench validity <evidence.json>` and `farmbench publish <evidence.json>`
are routed in `src/farmbench/cli.ts:275-306` to
`evaluatePublicationGate(args.slice(1), environment)`. Both print the full
`PublicationGateResult`; `publish` exits 2 when refused and never emits an
artifact: on success it prints `emitted: false` with the note that this is a
dry-run CLI (cli.ts:289-299).

## Attempt 1 - missing verifier (source-verified trace)

With evidence containing V1 but no `--season-seed`/`FARMBENCH_SEASON_SEED`:
V1 fails (see stage 5), `allowed` is false, `publish` returns exit 2 and the
output carries `report.results` with the V1 failure evidence string. The
artifact is withheld, which is the correct fail-closed behaviour.

## Attempt 2 - complete evidence, no board

`evidenceFromInput` (publish-gate.ts:151-162) always adds
`v10: { rankedAttemptCount: rankedAttemptCount ?? input.rankedAttemptCount ?? 0 }`.
With no `--board` and no v10 section, V10 sees 0 ranked attempts and fails. A
caller must pass `--board` (smallest `runCount` per entry) or a v10 evidence
section. This is fail-closed but means `farmbench publish` cannot succeed on a
bare evidence file even if every other gate is provided.

## Attempt 3 - forged V8 waiver

`parseCalibrationEvidence` (evidence.ts:561-603) copies `waived: true` from the
file, and `evaluateCalibration` (gates.ts:981-1002) passes any out-of-band
metric whose `waived` flag is true. A hand-written evidence file can therefore
waive a calibration deviation that no `CalibrationDeviationReview` covers. The
`calibration:report` script derives waivers from scoped reviews, but the
publication gate does not re-derive them.

## Assessment

The public surface cannot publish a partial bundle, and it cannot emit any
artifact at all (dry run). The V8 waiver boolean is the one place where a
publication attempt can pass on an unverified claim.
