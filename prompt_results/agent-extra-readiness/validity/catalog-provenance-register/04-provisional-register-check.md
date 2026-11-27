# Stage 4 — Provisional register check

Trace asserting provisional coverage; are provisional constants fully enumerated?

**What works [S/R].** `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage:974-985` throws `provisional register is missing low-confidence constants: …` when a low-confidence source id has no inventory row. `#assertProvisionalRegister:948-959` rejects duplicate ids and invalid estimates; `#untaggedProvisional:964-971` reports gaps against a required set. `scripts/calibration-report.ts:1069-1071` calls `assertProvisionalCoverage(PROVISIONAL_REGISTER, SOURCE_REGISTER.filter(r => r.confidence === 'low').map(r => r.constantId))` inside `buildCalibrationRelease`, so this check has a live production caller. Runtime probe: the call completed with no throw; coverage is 100% against 89 required ids. `lat.md/catalog-domains.md:19` documents this fail-closed behavior.

**What is broken [S].** `scripts/calibration-report.ts` is reachable only through `package.json:37 "calibration:report": "bun run scripts/calibration-report.ts"`; it is absent from `package.json:13 check` and from `scripts/release.ts#RELEASE_COMMANDS:30-55`. Its "release" result is therefore a report an operator must run manually, not a gate in the season publication path. `collectAutomatedValidityEvidence` (`src/farmbench/validity/evidence.ts:114-142`) expects V8 calibration evidence to be supplied externally, so V8 is missing in both `--self-check` and `--collect` probes.

**Fix.** Run `calibration:report --evidence-out` as part of `check` and as a `RELEASE_COMMANDS` step, feeding the V8 metrics into `validity:gates --collect`.
