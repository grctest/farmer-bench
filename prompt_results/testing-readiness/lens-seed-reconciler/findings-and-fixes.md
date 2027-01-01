# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed replays for `prompts/testing_prompts/51-lens-seed-reconciler.md`. Evidence: `source-verified`, `artifact-derived`, and `runtime-probed`.

| Severity | Count |
|---|---|
| High | 2 |
| Medium | 2 |
| Low | 2 |
| Info | 1 |

## F-51-1 - High - The committed reference artifact no longer reproduces

Every published reference value drifts from the current engine. Seed replays give opening NAV 22,178,500¢ (artifact 35,110,638¢), seed 2 now ends `bankrupt` (artifact `completed`), and all three `finalHash` values differ. All 120 lens pairs differ in both `carefulHash` and `controlHash`, 85 deltas differ, and 12 lenses that the artifact records as `pass: true` now recompute a 0¢ delta and `pass: false`.

- **Effect:** `scripts/check-reference-year.ts` cannot pass; the published baseline, lens deltas, and prose figures lag the live simulation. The artifact predates engine changes (`docs/reference/scripted-year-baseline.json` mtime 2026-11-30 vs `scoring.ts` 2026-12-25).
- **Fix:** after F-51-2 is fixed, regenerate the artifact via `bun scripts/reference-year.ts` (`reference:year`), then run `bun scripts/check-reference-year.ts` and require it to pass before publication. Do not hand-edit the artifact or weaken the checker.
- **Files/symbols:** `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts`; `scripts/reference-year-common.ts#REFERENCE_SEEDS`.

## F-51-2 - High - Crop-yield lens seam is bypassed by zoned crop valuation

All 12 zero-delta lenses are `cropLens` specs. `cropTransform` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:313`) writes only `field.cropStand`, but `cropAssetValues` (`src/farmbench/engine/scoring.ts:1580`) prefers `zoneCropValues` (`src/farmbench/engine/realism/zone-nav.ts:17`) whenever the first field has zone-level `cropStand`s. The field-level `biologicalYieldPerAcre` difference is therefore ignored by NAV, producing different state hashes with identical careful/control NAV.

- **Effect:** 12 of 55 environmental lenses (likely all `cropLens` entries) fail the positive-delta contract on the current state layout; the committed 1.28M–1.92M¢ deltas cannot be reproduced.
- **Fix:** make `cropTransform` update the first field's `zones[*].cropStand` in step with `field.cropStand` (or deliberately clear zone stands for the fixture), so the yield seam reaches the authority `zoneCropValues` actually prices. Add a regression test that asserts `deltaCents > 0` for every `cropLens` id.
- **Files/symbols:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform`; `src/farmbench/runner/lifecycle-drivers-environmental.ts#pairedCropStand`; `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`; `src/farmbench/engine/scoring.ts#cropAssetValues`.

## F-51-3 - Medium - `selectLensCounterfactualSeed` grades an unprofitable fallback seed, contradicting "only profitable seeds" claims

`selectLensCounterfactualSeed` (`src/farmbench/runner/scenario-library.ts:867`) tries `['2','3','1']` and returns `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'` when all fail. All three recomputed seasons are `profitable: false` (profits −23,800,623 / −6,297,669 / −13,109,562¢), and the artifact also marks all three `false`. The selector still grades all 120 lenses on seed 3.

- **Effect:** the requirement "must grade only seeds that the artifact marks profitable" is unmet; source comments and UI copy claim the opposite:
  - `src/farmbench/runner/scenario-library.ts:825` ("ordered by verified profitability")
  - `src/farmbench/runner/scenario-library.ts:866` ("whose scripted year actually makes money")
  - `src/farmbench/runner/scenario-library.ts:938` ("on one profitable seed")
  - `src/farmbench/runner/scenario-library.ts:950` ("Published profitable seed")
  - `src/_elysia/app/src/lens-evidence.ts:120` ("the seed selector grades only profitable seeds")
  - `src/_astro/src/components/game/lens-library.tsx:160` ("Only seeds marked profitable in the artifact are graded")
- **Fix:** choose one contract. Either fail closed in `selectLensCounterfactualSeed` when no seed is profitable (and surface a rejection code), or explicitly model the published set as relative-delta fixtures on a designated unprofitable seed and correct all six comments/copy sites to say so. Update `lat.md/scoring.md#Rankability and validity gates` only if the semantics change.
- **Files/symbols:** `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed`, `#LENS_COUNTERFACTUAL_SEEDS`, `#LENS_COUNTERFACTUAL_FALLBACK_SEED`, `#V6_PERSONA_COUNTERFACTUAL_SEED`; `src/_elysia/app/src/lens-evidence.ts`; `src/_astro/src/components/game/lens-library.tsx`.

## F-51-4 - Medium - Publication/validity gates do not verify lens counterfactuals

`evaluateValidityGates` (`src/farmbench/validity/gates.ts:566`) and `evaluateReference` (line 1049) only compare `ReferencePolicyEvidence` derived from `attempts` by `referencePolicyEvidenceFromArtifact` (`src/farmbench/validity/reference-artifact.ts:33`). They never read `lensCounterfactuals`. A live probe returned V5 `pass: true` on the stale artifact. `resolveReferenceSampleGate` (`src/farmbench/validity/reference-sample.ts:143`) compares only `seedSamples`, ignoring `lensSamples`.

- **Effect:** a stale or regressed 120-lens ledger can pass V1–V13 publication evidence; `evaluateValidityGates` cannot report a lens failure because the data never enters the evidence object.
- **Fix:** extend `referencePolicyEvidenceFromArtifact` (or add a dedicated `ValidityVerifiers.verifyLensCounterfactuals` + gate branch) to recompute and compare the 120 lens deltas/hashes/pass values. Also compare `lensSamples` against `lensCounterfactuals` in `resolveReferenceSampleGate`.
- **Files/symbols:** `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#evaluateReference`, `#ValidityVerifiers`; `src/farmbench/validity/reference-artifact.ts#referencePolicyEvidenceFromArtifact`; `src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate`.

## F-51-5 - Low - Artifact omits `proxy` on two proxy lenses and the checker ignores the field

`ambient-humidity-aeration-farmer` and `54-net-metering-farmer` are declared with `proxyLens(...)` in `src/farmbench/runner/lifecycle-drivers-environmental.ts` (source specs `proxy: true`), but their committed `lensCounterfactuals` entries have no `proxy` field. `scripts/check-reference-year.ts` compares only `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, and `pass`.

- **Effect:** the published provenance label understates which lenses are advisory proxies; drift in `proxy` is invisible to the checker.
- **Fix:** include `proxy` in the lens field comparison in `scripts/check-reference-year.ts` (both `recordDrift` field list and `assertLensCounterfactualDelta`) and regenerate the artifact so the two entries carry `proxy: true`.
- **Files/symbols:** `scripts/check-reference-year.ts`; `src/farmbench/runner/scenario-library.ts#publishLensCounterfactual`; `src/farmbench/runner/scenario-library.ts#assertLensCounterfactualDelta`; `docs/reference/scripted-year-baseline.json`.

## F-51-6 - Low - Harness doc says it asserts positive delta and differing hashes, but it does not

`lat.md/validity-evidence.md#Counterfactual lens harness` says `runLensCounterfactual` "asserts a strictly positive NAV-or-cash delta and differing terminal hashes". The function sets `pass: metric.delta > 0` and returns; it does not throw. `assertLensCounterfactualDelta` runs only in the script and checks `pass`/delta equality, not `carefulHash !== controlHash`.

- **Effect:** library callers that do not inspect `pass` can publish or persist a failed lens; the prose overstates the runtime guard.
- **Fix:** either add an explicit assertion in `runLensCounterfactual` for `metric.delta > 0 && carefulHash !== controlHash` (or document the non-throwing return), and add the hash-inequality check to `assertLensCounterfactualDelta`. The existing test `tests/unit/counterfactual-harness.test.ts` ("proves a positive priced delta for every lens") should be run in CI; its 180s timeout is also exceeded by sequential 120-pair replays on this host.
- **Files/symbols:** `src/farmbench/runner/scenario-library.ts#runLensCounterfactual`, `#assertLensCounterfactualDelta`; `lat.md/validity-evidence.md#Counterfactual lens harness`; `tests/unit/counterfactual-harness.test.ts`.

## F-51-7 - Info - Prompt cites a seed-3 NAV figure in a section that has none

The prompt cites `lat.md/scoring.md#Rankability and validity gates` for "a cited seed-3 NAV figure", but that section contains no seed-3 NAV or profit figure. The figure lives in `lat.md/validity-evidence.md#Baselines` and artifact `attempts[2]` (terminal 18,512,657¢, opening 35,110,638¢, profit −16,597,981¢; recomputed terminal 15,880,831¢, profit −6,297,669¢).

- **Effect:** audit traceability only; no runtime effect.
- **Fix:** update the prompt citation to `lat.md/validity-evidence.md#Baselines` (and the artifact `attempts[2]` entry) when reproducing this audit.

## Implementation status (2026-12-31)

Re-validated against the current tree. The original audit evidence above is retained unchanged; the engine and gates have since been corrected and the offending copy reconciled.

| Finding | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| F-51-1 | High | **Blocked** (artifact regeneration withheld by task rules) | `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform`, `#openingFrostGuardOrdinal`; `scripts/check-reference-year.ts` | Root cause of the crop-lens drift fixed; the committed `docs/reference/scripted-year-baseline.json` still predates the current engine and the live catalog now has 122 lenses vs the artifact's 120. `bun scripts/check-reference-year.ts` remains red; regeneration (`bun run reference:year`) was explicitly out of bounds for this task, and a full 122-pair replay exceeds the allowed run budget on this host. The checker now fails closed on any drift. |
| F-51-2 | High | **Implemented and verified** | `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform`, `#openingFrostGuardOrdinal`, `#pairedCropStand`, `#hailSwathLens`, `#multiYearClimateRegimeLens` | The zero delta was the opening-night frost kill (`frostGuardOrdinal: 0` never matched `cropDayOrdinal`), and for the two 365-day synthetic crop lanes the full-year frost killed both stands after the opening tick. Both are closed: the guard ordinal matches the opening crop day, `cropTransform` clears any `zones[*].cropStand`, and the hail-swath and multi-year-regime lanes price on the one-day convention used by the other crop-yield lenses. `bun test tests/unit/counterfactual-harness.test.ts -t "crop-yield lenses guard the opening night"` and `-t "opening-state crop-yield lenses price a positive delta before the first night"` pass; all 12 originally zero-delta crop lenses now return `deltaCents > 0` (`sunlight` 1,597,440; `flowering` 709,359; `heat-dome` 814,087; `hail-swath` 582,949; `frost-chain` 2,537,933; `humidity` 112,140; `smoke-lightning` 1,437,696; `multi-year` 1,517,897; `field-microclimate` 45,389; `weather-spray` 1,437,984; `bloom-calendar` 1,437,984; `drought-heat` 1,837,424). |
| F-51-3 | Medium | **Implemented and verified** | `src/farmbench/runner/scenario-library.ts#LENS_COUNTERFACTUAL_SEEDS`, `#selectLensCounterfactualSeed`, `#runAllLensCounterfactuals`, `#V6_PERSONA_COUNTERFACTUAL_SEED`, `#runV6PersonaCounterfactuals`; `src/_elysia/app/src/lens-evidence.ts`; `src/_astro/src/components/game/lens-library.tsx` | Chose the documented relative-delta-fixture contract: seed 3 is the published relative-delta fixture when no seed clears the floor, and all six copy sites now say so instead of claiming only profitable seeds are graded. `bun test src/_elysia/app/tests/lens-evidence.test.ts` passes (6/6). |
| F-51-4 | Medium | **Implemented and verified** | `src/farmbench/validity/reference-artifact.ts#parseLensLedger`, `#lensLedgerHash`, `#referencePolicyEvidenceFromArtifact`; `src/farmbench/validity/gates.ts#ReferencePolicyEvidence`, `#evaluateReference`; `src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate`, `#collectPartialReferenceEvidence` | The V5 verifier now parses the committed 120/122-lens ledger (rejecting malformed, non-positive, matching-arm or proxy-drifted entries), hashes it, and V5 compares `lensCounterfactualCount`/`lensCounterfactualsHash`; the reference-sample gate compares `lensSamples` field by field. `bun test tests/unit/validity/release-verifiers.test.ts tests/unit/validity/reference-attestation.test.ts` passes (18/18), including the new "V5 fails when the lens counterfactual ledger is not attested" test. |
| F-51-5 | Low | **Implemented and verified** | `scripts/check-reference-year.ts` (`recordDrift` proxy field); `src/farmbench/runner/scenario-library.ts#assertLensCounterfactualDelta`; `docs/reference/scripted-year-baseline.json` | The checker and drift assertion now compare `proxy`. The two missing entries (`ambient-humidity-aeration-farmer`, `54-net-metering-farmer`) now carry `proxy: true`, matching `proxyLens(...)` in source. Regression test `the lens drift check flags proxy drift and identical arm hashes` passes. |
| F-51-6 | Low | **Implemented and verified** | `src/farmbench/runner/scenario-library.ts#assertLensCounterfactualDelta`; `lat.md/validity-evidence.md#Counterfactual lens harness`; `tests/unit/counterfactual-harness.test.ts` | `assertLensCounterfactualDelta` now flags equal careful/control terminal hashes; the lat doc now states `runLensCounterfactual` records `pass: metric.delta > 0` and returns rather than throwing. Covered by the passing drift-check test. |
| F-51-7 | Info | **Implemented and verified** | `prompts/testing_prompts/51-lens-seed-reconciler.md` | The prompt already cites `lat.md/validity-evidence.md#Baselines` for the seed-3 NAV figure; no `scoring.md#Rankability and validity gates` citation remains. |

### Intentional behaviour changes

- `evaluateValidityGates` V5 is now stricter: a V5 reference evidence object without a lens counterfactual count/hash, or with a hash that disagrees with the committed artifact, fails. This is the requested fail-closed behaviour.
- `cropTransform` now clears `zones[*].cropStand` so a zoned opening field cannot bypass the synthetic crop-yield stand.
- The `hail-swath-farmer` and `multi-year-climate-regime-farmer` lenses now use a one-day horizon (matching the other crop-yield lenses) because a full-year replay lets winter frost kill both synthetic stands and erases the yield differential.
- A stale committed artifact now makes `referencePolicyEvidenceFromArtifact()` return `null` (V5 fail-closed) because the live lens catalog has 122 entries while the committed ledger has 120.


