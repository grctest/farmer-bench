# Stage 8 - Evidence and settlement: is a fixed-seed 365-day year's replay and manifest verification real or cosmetic?

## Contract (docs)

- `README.md`: 365 days, 4 phases, 1,460 ticks, thousands of tool calls; "the same seed produces the same farm, byte for byte".
- `lat.md/testing.md#Golden runs`: the 24-tick canary pins early-run identity; the former 1,460-tick shards were removed; long-horizon drift rests on the nightly double-run, property suites and the reference-year artifact.
- `lat.md/runner-scripts.md#Scripted farm driver`: the fixed-seed 365-day reference lives at `docs/reference/scripted-year-baseline.json`.
- `lat.md/validity.md#Nightly harness`: the nightly harness runs driver samples twice and requires equal terminal hashes.

## Evidence inventory (static)

| Artifact | Horizon | What it proves | What it does not |
| --- | --- | --- | --- |
| `tests/golden/canary-hashes.ts` | 24 ticks | early-run state-hash identity | a full year |
| `docs/reference/scripted-year-baseline.json` | 365 days x 3 seeds | scripted finalHash + NAV reproduction | agent runs, frames, manifests |
| `lat.md` nightly harness (`nightly-harness.ts`) | sampled drivers, run twice | equal terminal hashes for the same seed | frame-level or manifest-level identity |
| `season` attempt archives | 365-day AI runs | persisted state, score, archive | any post-hoc replay against the seal |
| `wheat-730d` baseline | 730 days | a long-horizon consequence pin | canonical replay of the manifest |

The committed reference year is itself thin: all three seeds report `"profitable": false` and `"harvestedCropLots": 0`, so the year-long probe never books crop revenue. That is outside the profitability question but relevant here: the artifact proves hash stability of a run that does almost nothing.

## Code trace

- `src/farmbench/runner/scripted.ts#runScriptedFarmYears` returns `finalHash = stateHash(sanitizeCanonicalInput(session.run.state))` (lines 424-426, 971-973) - a **sanitized copy**, not the live state.
- `src/farmbench/validity/runtime-reprobe.ts#reprobeSeveritySample` records `beforeStateHash`/`afterStateHash` per seam but sets `pass = envelope.ok && code === expectedCode` (lines 68-84); the hashes never affect the verdict.
- `src/farmbench/validity/nightly-harness.ts` compares `stateHash(firstRun.state) !== stateHash(secondRun.state)` (line 194) and `snapshot(firstRun).stateHash !== stateHash(firstRun.state)` (line 212) - genuine double-run equality on sampled drivers.
- `scripts/reference-year.ts` writes `ruleset: 'standard'` into the artifact (line 59) even though `createRun` always resolves `realism_v1` (`engine/run-config.ts#resolveRunConfig`).

## What works

- The deterministic core is real: seeded streams, one system order, canonical serialization, invariant gates.
- The nightly harness does a true same-seed double run and fails on non-determinism for its sampled drivers.
- The scripted reference re-run compares a full 365-day year against committed hashes, and `check-reference-year.ts` fails on drift.

## What is broken or missing

### F-08 (Medium) The text-only tool surface is silently capped

`src/farmbench/providers/prompt.ts#visibleToolNames` (line 321) slices at `MAX_PROMPT_TOOL_NAMES = 200` (line 217). The registry modules contain roughly 528 ordered entries (`order:` literals across 97 files under `src/farmbench/tools`), so a text-only caller sees well under half the surface, with no marker saying anything was dropped (the prompt line at 644 just joins the slice). Native tool callers receive all schemas, so this only affects the text protocol - but that is the protocol a text-only farmer uses. Fix: append `(+N more tools; call list_tools)` or provide a discovery tool/page, and disclose the omission count.

### F-09 (Medium) The reference-year probe hashes a sanitized state, not the real one

`sanitizeCanonicalInput` (scripted.ts lines 85-122) drops `undefined` object properties, converts `undefined` array items to `null` and dedupes object identity before hashing. `canonicalHash` would throw on `undefined`, so if live state ever carried one, the reference probe would still produce a clean `finalHash` over a different object graph. The check can pass while the state is not canonically hashable. Fix: hash the live state (`stateHash(session.run.state)`) and fail if it throws; assert `sanitizeCanonicalInput(state)` is identity at the boundary.

### F-10 (Medium) `runtimeReprobe` hash evidence cannot change its decision

The reprobe records before/after state hashes for six seams, but `pass` ignores them. A seam that returns `OK` while mutating state unexpectedly (or while failing to mutate state at all) scores the same. Fix: add per-seam expectations (`expectNoStateChange` for reads, `expectStateChange` for `end_phase`) and fail the case when the hash verdict disagrees.

### F-17 (Low) A comment misstates the snapshot digest

`snapshot-storage.ts` lines 69-73: "(canonicalHash = sha256 over the canonical string)". `canonicalHash` is SHA-256 over a domain-prefixed string; the stored `state_hash` is the unprefixed digest. This is exactly the ambiguity that produces F-01/F-03. Fix the comment.

### F-20 (Low) The committed reference artifact is labelled with the wrong ruleset

`scripts/reference-year.ts` line 59 hardcodes `ruleset: 'standard'`, while `runScriptedFarmYears` -> `createRun` always resolves `realism_v1` (`lat.md/architecture.md#Rulesets and comparability`). If `standard` was meant as the difficulty tier, it is under the wrong key. A reader using the artifact as replay evidence is told the wrong ruleset. Fix: write the resolved `state.runConfig.rulesetId` (and difficulty separately) into the artifact and regenerate.

### F-21 (Low) The typed state-envelope codec is test-only

`src/farmbench/engine/state/canonical.ts` (`toCanonical`, `parseCanonicalEnvelope`, `encodeCanonical`, `hashCanonical`, `roundTripCanonical`) and `src/farmbench/engine/state/model-canonical.ts` (`toModelCanonical`, `hashModel`, `roundTripModel`) have no production caller; the docs say so for the model codec (`lat.md/state-model.md#Model canonicalization`). `src/farmbench/validity/authority-map.ts` (lines 120-127) nevertheless describes `toCanonical` as serving "canonical persistence and digests", which overstates it. Fix: correct the authority rationale, or wire the codec at the persistence boundary if that was the intent.

## Verdict

For a fixed-seed 365-day year, **bit-identical replay and manifest verification are not demonstrated end-to-end**. What is real: deterministic state evolution, a 24-tick hash canary, a scripted-year hash re-run, and a nightly double-run on sampled drivers. What is cosmetic or absent: frame-for-frame replay against a sealed manifest (F-01/F-06), manifest-to-state binding at the season level (F-04), and a reproducible local seal (F-05). The farmer persona can play the year through tools, but cannot capture, replay and verify its own run's canonical identity with the shipped surface.

## Evidence

| Claim | Citation |
| --- | --- |
| 24-tick canary | `tests/golden/canary-hashes.ts#NOOP_GOLDEN_TICKS` |
| Reference year content | `docs/reference/scripted-year-baseline.json` (attempts for seeds 1-3) |
| Sanitized final hash | `src/farmbench/runner/scripted.ts` (lines 85-122, 424-426) |
| Reprobe verdict ignores hashes | `src/farmbench/validity/runtime-reprobe.ts` (lines 68-84) |
| Nightly double-run | `src/farmbench/validity/nightly-harness.ts` (lines 194, 212) |
| 200-name cap | `src/farmbench/providers/prompt.ts` (lines 217, 321-371, 644-648) |
| Reference artifact ruleset label | `scripts/reference-year.ts` (line 59) |
| Envelope codec | `src/farmbench/engine/state/canonical.ts`, `src/farmbench/engine/state/model-canonical.ts`, `src/farmbench/validity/authority-map.ts` (lines 120-127) |
