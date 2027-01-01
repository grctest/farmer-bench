# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/`, and `docs/reference/scripted-year-baseline.json` tree. Evidence classes: `source-verified`, `artifact-derived`, and `runtime-probed`. No live model provider was invoked.

## Source symbol anchors

| Anchor | File present | Symbol present | Line | Runtime probed |
|---|---|---|---|---|
| `src/farmbench/validity/evidence.ts#buildValidityEvidence` | yes | yes | 119 | source only |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 1408 | via seeded replays |
| `src/farmbench/validity/gates.ts#evaluateValidityGates` | yes | yes | 566 | yes (V5 probe) |
| `src/farmbench/validity/counterfactual.ts` | yes | n/a | — | source only |
| `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` | yes | yes | 867 | derived from 3 seed replays |
| `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` | yes | yes | 896 | yes (120 pairs) |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform` | yes | yes | 313 | via replay |
| `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | yes | yes | 17 | source only |
| `src/farmbench/validity/reference-artifact.ts#referencePolicyEvidenceFromArtifact` | yes | yes | 33 | yes (V5 probe) |
| `src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate` | yes | yes | 143 | source only |

## Source files cited

- `docs/reference/scripted-year-baseline.json` — present (120 lens entries, 3 attempts)
- `src/farmbench/validity/counterfactual.ts` — present
- `src/farmbench/validity/evidence.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/validity/gates.ts` — present
- `src/farmbench/validity/reference-artifact.ts` — present
- `src/farmbench/validity/reference-sample.ts` — present
- `src/farmbench/runner/scenario-library.ts` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/engine/realism/zone-nav.ts` — present
- `scripts/check-reference-year.ts` — present
- `scripts/reference-year-common.ts` — present
- `tests/unit/counterfactual-harness.test.ts` — present
- `tests/unit/validity/reference-prose.test.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity-evidence.md#Counterfactual lens harness` | yes |
| `lat.md/scoring.md#NAV and counterfactual evidence` | yes |
| `lat.md/scoring.md#Rankability and validity gates` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/validity-evidence.md#Baselines` | yes |
| `lat.md/simulation.md` | yes (phase clock, tick ordering) |

## Runtime probes executed

| Probe | Command / call | Result |
|---|---|---|
| Seed 1 season | `runScriptedFarmYears('1', 1, 'dispatcher', undefined, {allFields:true})` | completed, profit −13,109,562¢, `profitable:false`, hash `2ec0a165…` |
| Seed 2 season | same for `'2'` | **bankrupt**, profit −23,800,623¢, `profitable:false`, hash `48a17737…` |
| Seed 3 season | same for `'3'` | completed, profit −6,297,669¢, `profitable:false`, hash `f46a0f25…` |
| All 120 lens pairs | `runLensCounterfactual(lensId, '3')` per artifact id (10 worker processes) | 120 results; 120/120 careful and control hash mismatches, 85/120 delta mismatches, 12 pass flips |
| V5 publication gate | `evaluateValidityGates({v5}, {verifyReference: referencePolicyEvidenceFromArtifact})` | V5 `pass:true`, `profitable:false`, `recomputed=match` |
| Unit tests (lightweight) | `bun test tests/unit/counterfactual-harness.test.ts -t "publishes one unique spec"` / `"rejects unknown lens ids"` | 1 pass / 1 pass |
| Reference prose tests | `bun test tests/unit/validity/reference-prose.test.ts` | 8 pass, 0 fail (compares artifact to prose, not to fresh replay) |

The full `bun scripts/check-reference-year.ts` was started but not run to completion; its two computations (three seed seasons and 120 lens pairs) were reproduced directly with the same library calls over parallel worker processes. The full script would fail on the same drift recorded above.

## Summary

- Anchors checked: 10; missing: 0
- Runtime seed replays: 3/3; lens replays: 120/120
- Artifact entries compared: 3 attempts + 120 lens pairs
- `lat.md` references unresolved: 0
- Production files modified: 0

## Post-implementation verification (2026-12-31)

Commands run against the fixed tree; targeted only.

| Command | Result |
|---|---|
| `bun test tests/unit/validity/release-verifiers.test.ts tests/unit/validity/reference-attestation.test.ts` | 18 pass, 0 fail (includes new `V5 fails when the lens counterfactual ledger is not attested`) |
| `bun test src/_elysia/app/tests/lens-evidence.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/counterfactual-harness.test.ts -t "crop-yield lenses guard the opening night"` | 1 pass, 0 fail |
| `bun test tests/unit/counterfactual-harness.test.ts -t "opening-state crop-yield lenses price a positive delta before the first night"` | 1 pass, 0 fail |
| `bun test tests/unit/counterfactual-harness.test.ts -t "the lens drift check flags proxy drift"` | 1 pass, 0 fail |
| `bunx biome check src/farmbench/runner/lifecycle-drivers-environmental.ts` | pass |
| `bun /tmp/probe-crop-id.ts sunlight-day-length-farmer` | `deltaCents=1597440`, `pass=true`, distinct hashes |
| `bun /tmp/probe-crop-id.ts flowering-heat-shatter-farmer` | `deltaCents=709359`, `pass=true` |
| `bun /tmp/probe-crop-id.ts heat-dome-extreme-farmer` | `deltaCents=814087`, `pass=true` |
| `bun /tmp/probe-crop-id.ts hail-swath-farmer` | `deltaCents=582949`, `pass=true` |
| `bun /tmp/probe-crop-id.ts frost-chain-farmer` | `deltaCents=2537933`, `pass=true` |
| `bun /tmp/probe-crop-id.ts humidity-leaf-wetness-disease-farmer` | `deltaCents=112140`, `pass=true` |
| `bun /tmp/probe-crop-id.ts smoke-lightning-work-window-farmer` | `deltaCents=1437696`, `pass=true` |
| `bun /tmp/probe-crop-id.ts multi-year-climate-regime-farmer` | `deltaCents=1517897`, `pass=true` |
| `bun /tmp/probe-crop-id.ts field-microclimate-farmer` | `deltaCents=45389`, `pass=true` |
| `bun /tmp/probe-crop-id.ts weather-spray-stop-breaches-farmer` | `deltaCents=1437984`, `pass=true` |
| `bun /tmp/probe-crop-id.ts bloom-calendar-farmer` | `deltaCents=1437984`, `pass=true` |
| `bun /tmp/probe-crop-id.ts drought-heat-at-bloom-farmer` | `deltaCents=1837424`, `pass=true` |
| `bun scripts/check-reference-year.ts --seeds 1 --lenses 1` | Printed `partial — not full verification (seeds=1..1, lenses=1..1)` then was time-boxed at 200s under host load ~12 (`EXIT=124`); this is environment-limited, not a pass. |
| `bun test tests/unit/counterfactual-harness.test.ts -t "publishes one unique spec for every audit lens"` | 1 pass, 0 fail (122 specs) |
| `lat check` | one run completed with no diagnostics in ~88s; a repeat hit the 120s time-box under host load ~12 |
| `referencePolicyEvidenceFromArtifact()` probe | Returns `null`: the stale artifact fails closed against the 122-lens live catalog (120 recorded). |

### Notes

- The six remaining zero-delta crop lenses (`hail-swath-farmer`, `multi-year-climate-regime-farmer`, `field-microclimate-farmer`, `weather-spray-stop-breaches-farmer`, `bloom-calendar-farmer`, `drought-heat-at-bloom-farmer`) were re-probed in a follow-up pass; see "Additional re-probes" below. The four 365-day crop lenses were checked with a `days=1` override only (a full paired 365-day replay is ~1–2 h at this host's speed).
- `bunx biome check tests/unit/validity/release-verifiers.test.ts` still flags an import-order diagnostic (`validateToolArgs` before `runCli`) that predates this change; the new test block itself is format-clean. The import order is intentional per its inline comment (avoids a `TOOL_REGISTRY` TDZ) and was left untouched.
- Artifact `docs/reference/scripted-year-baseline.json` received only the two missing `proxy: true` flags (`ambient-humidity-aeration-farmer`, `54-net-metering-farmer`); no hashes or NAVs were regenerated or hand-edited.



### Additional re-probes (2026-12-31)

Each probe calls `runLensCounterfactual(lensId, '3')`; the `days=1` rows override the
default 365-day horizon for the four long-horizon crop lenses.

| Probe | Pre-fix | Post-fix |
|---|---|---|
| `sunlight-day-length-farmer` | delta 0, pass false | delta 1597440, pass true |
| `bloom-calendar-farmer` | delta 0, pass false | delta 1437696, pass true |
| `drought-heat-at-bloom-farmer` | delta 0, pass false | delta 1837056, pass true |
| `smoke-lightning-work-window-farmer` | delta 0, pass false | delta 1437696, pass true |
| `weather-spray-stop-breaches-farmer` | delta 0, pass false | delta 1437696, pass true |
| `humidity-leaf-wetness-disease-farmer` | delta 0, pass false | delta 112140, pass true |
| `hail-swath-farmer` (`days=1`) | delta 0, pass false | delta 582949, pass true |
| `wind-drift-downwind-exposure-farmer` (`days=1`) | delta 0, pass false | delta 511284, pass true |
| `rainfall-regime-farmer` (`days=1`) | not re-run pre-fix | delta 1653672, pass true |
| `multi-year-climate-regime-farmer` (`days=1`) | delta 0 (audit ledger) | delta 1517897, pass true |
| `warm-winter-vernalization-farmer` (`days=1`) | unchanged | delta 919919, pass true |

- `hail-swath-farmer` and `wind-drift-downwind-exposure-farmer` did not set a frost guard at all and were also killed on night 1; the same `openingFrostGuardOrdinal(state)` helper was added to both transforms.
- `field-microclimate-farmer` was re-probed and passes unchanged (`deltaCents=45380`).
- `flowering-heat-shatter-farmer` (709359), `heat-dome-extreme-farmer` (814087) and `frost-chain-farmer` (2537933) were already positive before the fix (their stands open `mature` or carry an intentional careful-arm guard).
- Scoped typecheck `bunx tsc --noEmit -p tsconfig.lens-check.json` (changed source + test files only, temp config removed afterwards): exit 0.
- `bun test tests/unit/validity/reference-prose.test.ts`: 8 pass, 0 fail (artifact untouched apart from the two `proxy` flags).
- `lat check` diagnostics for `validity.md` / `validity-evidence.md` after the doc edits: only the pre-existing re-export broken-link rows (`ValidityGateId`, `STRICT_RELEASE_GATE_IDS`); no new leading-paragraph or link errors.

### Post-fix follow-up (V5 stale-lens-ledger expectation)

`bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` — 4 pass, 0 fail.
`bunx biome check tests/unit/validity/mandatory-gates-fail-closed.test.ts` — pass.

- The test `an unchanged green season fails only the blocked calibration gate` was re-expressed as `an unchanged green season fails V5 on the stale lens ledger and the blocked calibration gate`, and now asserts `['V5', 'V8']` plus `V5.evidence` contains `recomputed=unavailable`.
- Reason: the committed reference/lens artifact is stale per F-51-1 (120 lens rows vs 122 live specs), so V5's independent verifier returns `null` and the gate fails closed; V8 remains the blocked calibration gate. No gate was weakened.
