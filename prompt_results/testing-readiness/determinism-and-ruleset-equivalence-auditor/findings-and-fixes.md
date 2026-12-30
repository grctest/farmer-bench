# Findings and fixes

Ranked by severity for the determinism and ruleset-equivalence audit. Re-derived on 2026-12-28 from the current tree. Evidence classes as in [README.md](README.md).

## F1 — HIGH — Committed golden no-op canary is stale (blocks V4 / golden coverage)

- **Evidence:** `test-verified` (`bun test tests/golden/noop-run.test.ts` fails) + `runtime-probed`.
- **Observed:** For `NOOP_GOLDEN_SEED = 'farmbench-noop-golden-v1'`, the current `catalogHash` is `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`, but `tests/golden/canary-hashes.ts:3-4` pins `b4a67a867d8ba0fd552466c8f668b0b07857569410a51fb4d1d1df0ca04d39ac`. Current initial state hash is `7d45635952e4a4666270c0773cdef65dcf1c519a1f819eed7c4bf4c5a5cd4a54` vs canary `883d2ef4dcd06349aae6dfd130a9667f43a837f93d1f1051f6fdf4423e7be0ff`. The test aborts on the catalog-pin assertion at line 26, so the 24-tick canary chain was not re-run.
- **Why it matters:** The prompt's "same seed replays bit-identically" guarantee cannot be confirmed against the committed golden vector; the publication gates' golden-coverage evidence (V4) cannot pass while this pin is stale.
- **Exact fix:** Identify the intended catalog or engine change that moved the hash and either revert it or refresh the canary through the sanctioned path — `bun run golden:update` (`scripts/generate_noop_golden.ts`) plus the metadata required by `scripts/check-golden-updates.ts` (golden-update trailer and `CHANGELOG.md` `comparability:` note). Do **not** silently edit `tests/golden/canary-hashes.ts`.

## F2 — HIGH — Committed reference-year baseline disagrees with the current engine

- **Evidence:** `runtime-probed` + `source-verified` (`docs/reference/scripted-year-baseline.json`).
- **Observed:** The baseline records seed `1` opening NAV `35,110,638` (line 18); current `snapshot(createRun({seed:'1'})).navCents` is `22,137,700`. The full 365-day `reference:check` was not run (each 1 m tick is ~5–9 s), but the opening-NAV mismatch alone shows the committed fixture no longer reproduces.
- **Why it matters:** Reference comparability and any validity evidence bound to the reference artifact cannot be trusted against current code.
- **Exact fix:** After resolving F1's provenance question, regenerate the reference artifact with `bun run reference:year` (and any mandated metadata) rather than hand-editing `docs/reference/scripted-year-baseline.json`; record the catalog/engine version change in `CHANGELOG.md`.

## F3 — MEDIUM — `resolveRunConfig` silently ignores `selection.livestockDetail`

- **Evidence:** `runtime-probed` + `source-verified`.
- **Observed:** `resolveRunConfig(catalog, { livestockDetail: 'herd' })` returns `{ livestock: { detail: 'individual' } }`; `createRun({ livestockDetail: 'herd' })` silently drops the selection because `src/farmbench/engine/run-config.ts:238` hard-codes `livestock: { detail: 'individual' }`. In contrast, `createRun({ runConfig: { livestock: { detail: 'herd' } } })` does set `herd` through `mergeRunConfig`.
- **Why it matters:** An accepted selection field that never takes effect is a silent configuration lie and could mislead a comparability reviewer into believing fidelity changed.
- **Exact fix:** In `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 238), use `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }`; or, if single-mode is truly forced, remove `livestockDetail` from `RunConfigSelection` and from `CreateRunOptions`/`facade.ts` (lines 154–156) and reject it as unknown.

## F4 — MEDIUM — `runTick` exact-set guard is skipped when `expected` is omitted

- **Evidence:** `source-verified` + `runtime-probed` (order/duplicate/unknown still throw; exact-set only throws with `expected`).
- **Observed:** `src/farmbench/engine/tick.ts#runTick` (lines 83–97) calls `assertSameSystemSet` only when `expected !== undefined`. `facade.ts#endPhase` always supplies `standardSystemNames` for its default path, but a direct caller passing a custom `systems` array without `expected` can run a subset or extra system and silently change physics.
- **Why it matters:** The docs (`lat.md/simulation.md#Tick ordering`) state a silent divergence is a comparability break and must throw; the guard is only as strong as the caller remembering `expected`.
- **Exact fix:** In `src/farmbench/engine/tick.ts#runTick`, make `expected` required whenever a non-empty `systems` set is supplied (or default it to the canonical non-reserved slots) and require explicit opt-out for benchmark-only subsets.

## F5 — LOW — `localeCompare` used in observation/prompt-reachable ordering

- **Evidence:** `source-verified` + `runtime-probed` (current values sort identically across `C`, `tr_TR`, `de_DE`, `sv_SE`; latent risk only).
- **Observed:** `src/farmbench/engine/harvest-logistics.ts:254` sorts crew ids with `localeCompare` before naming them in alert ids/messages (`harvestlog:crew-overlap:${first.id}:${second.id}`), and those alerts feed `observe-views.ts:7635` and therefore observation/prompt content. `src/farmbench/engine/finance-system.ts:69` sorts inventory lots with `localeCompare` (sum only, harmless today). `src/farmbench/runner/dispatcher.ts:653` sorts phase-lock diagnostics with `localeCompare`. This contradicts the rule in `lat.md/simulation.md#Determinism` and `lat.md/design-decisions` that `localeCompare` is reserved for human-facing display.
- **Why it matters:** A locale whose collation differs from UTF-16 code-unit order would change alert ids/messages and could fork prompt hashes (`src/farmbench/providers/types.ts#promptFingerprint`).
- **Exact fix:** Replace the three comparators with `compareCodeUnits` from `src/farmbench/core/canonical.ts` (`harvest-logistics.ts:254`, `finance-system.ts:69`, `dispatcher.ts:653`).

## F6 — LOW — `zonesEnabled` / `gridEnabled` are stored but never consumed

- **Evidence:** `source-verified` + `runtime-probed`.
- **Observed:** `SPATIAL_DEFAULTS` pins both `true`, and `resolveRunConfig` stores them, but no engine code reads `runConfig.spatial.zonesEnabled`/`gridEnabled`; `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:612`) checks only `gridRef`/zones presence. `assertRunConfig` requires both keys when `spatial` is present.
- **Why it matters:** Dead toggles contradict the single-mode documentation and could make future fidelity diffs diverge from `adapterConfigDigest` (which hashes only `spatialCellM`).
- **Exact fix:** Either drop the flags from `SpatialConfig`/`resolveSpatialConfig` and force true, or consume them in `gridTickEnabled`/`buildStartingState` and include them in `adapterConfigDigest`/`detectAdapterDrift`.

## F7 — INFO — Legacy records that omit the entire `runConfig` block are not physics-identical

- **Evidence:** `runtime-probed` + `source-verified`.
- **Observed:** Omitting only `runConfig.rulesetId` leaves physics identical after 4 ticks (`canonicalHash` equal after stripping `runConfig`). Removing the whole `runConfig` changes `livestock.detail` to the legacy `herd` fallback (`src/farmbench/engine/livestock.ts:548`), changes weather-seed-dependent subsystems to `'farmbench'` (`src/farmbench/engine/drying.ts:2436`, `manure-storage.ts:984`, `automation-effects.ts:536`, etc.), and changes notice sets.
- **Why it matters:** The prompt's "legacy record omitting the ruleset id" contract is satisfied, but operators should not assume a record missing all of `runConfig` stays physically identical.
- **Exact fix:** No code change required for the stated contract. If legacy resumes should stay comparable, add a migration in `facade.ts#restoreRun` that fills `runConfig` defaults (except `weatherSeed`, which can use the restored run's seed) before ticking; otherwise document the fallback explicitly.

## Verified correct / non-findings

- `resolveRunConfig` always stamps `rulesetId: 'realism_v1'`; non-`realism_v1` overrides are rejected by `assertRunConfig`; `catalogSystemOptions` is ruleset-id-agnostic.
- `SPATIAL_DEFAULTS` is 1 m with zones and grid on; `resolveSpatialConfig` accepts only 1/5/10 m and defaults zones/grid true.
- `runTick` rejects unknown, duplicate and out-of-order systems; `endPhase` supplies the exact expected set for the default path.
- Stream isolation holds structurally and under perturbed probes; the 79 stream names are distinct.
- Canonical hashing is insertion-order, non-ASCII-key, process, timezone and locale stable; `-0` normalizes.
- Call-pattern invariance holds across `callId` choices, batching and idempotent replay.
- Season seed commitment, replicate derivation and mismatch rejection are deterministic and locale-independent.
- Metamorphic suite 12/12; nightly harness 20,000 examples `blocked:false`; ruleset parity pass; archive root stable and verifiable.
