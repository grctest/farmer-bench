# Stage 4 — Scope validation

**Contract:** `CalibrationDeviationReview` (`src/farmbench/validity/calibration.ts:1352–1369`) declares `sourceId`, `sourceVersion` ("Source packet/version the sign-off applies to (scope binding)", line 1360), `observedMin`, `observedMax`, `expiresOn` and `decision`. `lat.md/validity.md:25` says waivers are "scoped".

**Live caller chain:** `scripts/calibration-report.ts#buildCalibrationRelease` (1059) → `calibrationAcceptanceGate` (1095) and `calibrationEvidence` (1096) → `deviationReviewFor` (`calibration.ts:1441`) → `evaluateValidityGates` (`src/farmbench/validity/gates.ts:182`) → `evaluateCalibration` (`gates.ts:433–459`, pass rule at 441–455).

**What is actually checked inside `deviationReviewFor` (`calibration.ts:1446–1466`):**

| Scope field | Checked? | Code |
|---|---|---|
| `bandId` | yes | 1448 |
| `observedMin` / `observedMax` vs `result.observed` | yes | 1449–1460 |
| `expiresOn` vs `asOf` | yes | 1461–1463 |
| `sourceVersion` | **no** | field declared at 1361, never read |
| `sourceId` vs band source | **no** | field declared at 1355, never read |

A whole-tree search for `sourceVersion` across `src/` and `scripts/` finds exactly five occurrences, all in `calibration.ts`: the interface declaration (1361) and the four review literals (1376, 1389, 1402, 1417). There is no band-side field (see `CalibrationBand` 243–256 and `CalibrationBandResult` 274–288) and no `SourceRecord.edition` (`src/farmbench/catalog/source-register.ts:17`) populated for these sources.

**Probe (`evidence/waiver-probe2.json`, all four real reviews present, one mutated at a time):**

- `one review wrong sourceVersion` (`packet-v99`) → `reviewDecision: "accept"`, `gateOk: true`, `targetBlocked: false`, `waivedForTarget: true`.
- `one review wrong sourceId` (`wrong-source`) → same result: gate stays green.
- Control `one review wrong range` → `reviewDecision: null`, `gateOk: false`, `targetBlocked: true`.
- Control `all real reviews` → green as expected.

**Finding:** sourceVersion and sourceId scope binding is dead metadata. A deviation review from the wrong packet/edition, or about a different source, still keeps an out-of-band band green. The control probes prove the other scope dimensions are live, so this is a specific hole, not a general failure of the lookup.

**Fix:** extend `deviationReviewFor` to receive the `CalibrationBand`/`CalibrationBandResult` source; require `review.sourceId === result.sourceId` and `review.sourceVersion === findSource(SOURCE_REGISTER, result.sourceId).edition` (fail closed when either side is absent); add `edition: 'packet-v1'` to the four source records in `source-register.ts`; pass the band into the function from `calibrationAcceptanceGate:1321` and all three `calibrationEvidence` sites (1493, 1515, 1522). Add unit tests covering wrong sourceVersion, wrong sourceId, wrong range, expired and wrong band.
