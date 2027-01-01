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

## Implementation status

Re-verified against the current tree (the shared workspace has moved past HEAD
`412ab859`; the verification below ran on 2026-12-30). Findings F3–F7 are fixed
and exercised; F1/F2 are environment-blocked as described.

| # | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | HIGH | **Blocked (environment-limited)** | none (golden fixtures must not be regenerated here) | `bun test tests/golden/noop-run.test.ts` still fails at the catalog pin: current `catalogHash = d2d1afd0…`, `NOOP_GOLDEN_CATALOG_HASH = f213f8c1…` (`tests/golden/canary-hashes.ts`); current golden-seed initial state hash `cea839cd…` vs pinned `7d456359…`. The catalog content has moved again via unrelated in-tree changes (`git diff --stat 412ab859 HEAD -- src/farmbench/catalog`), and `bun run golden:update` is explicitly out of scope for this task. |
| F2 | HIGH | **Blocked (environment-limited)** | none (reference fixture must not be regenerated here) | `bun /tmp/opennav.ts` reports seed `1` opening NAV `22,137,700`, while `docs/reference/scripted-year-baseline.json` records `35,110,638`; full `reference:year` is out of scope for this task and the fixture is not hand-edited. |
| F3 | MEDIUM | **Implemented and verified** | `src/farmbench/engine/run-config.ts#resolveRunConfig` now uses `resolveLivestockDetail(selection.livestockDetail)` instead of hard-coding `individual`. | `tests/unit/w1-run-config-detail.test.ts` new cases `resolveRunConfig honours the livestock detail selection` and `createRun honours livestockDetail and pins zones and grid on`; probe `bun /tmp/det_fix_probe.ts` printed `detail: "herd"` for both `resolveRunConfig` and `createRun`. |
| F4 | MEDIUM | **Implemented and verified** | `src/farmbench/engine/tick.ts#RunTickOptions.allowPartialSystems` and `#runTick` now throw when a non-empty `systems` set omits `expected` unless the explicit opt-out is passed. | `tests/unit/engine/tick.test.ts` new case `rejects a non-empty system set when expected is omitted`; `tests/unit/engine/tick-completeness.test.ts` renamed case `runTick requires an expected set for a non-empty system set`; probe `bun /tmp/det_fix_probe.ts` showed the TypeError text and that `allowPartialSystems: true` still ticks. 101 existing unit-tick call sites were updated to pass the explicit opt-out. |
| F5 | LOW | **Implemented and verified** | `src/farmbench/engine/harvest-logistics.ts` (crew-overlap alert ordering), `src/farmbench/engine/finance-system.ts` (inventory lot ordering), `src/farmbench/runner/dispatcher.ts` (phase-lock ordering) now use `compareCodeUnits`; no `localeCompare` remains in `src/farmbench/`. | `tests/unit/engine/harvest-logistics.test.ts` new case `overlap alert ids order crew ids by code unit, not locale` yields `harvestlog:crew-overlap:B:a`. |
| F6 | LOW | **Implemented and verified** | `src/farmbench/engine/run-config.ts#resolveSpatialConfig` now always resolves `zonesEnabled: true` and `gridEnabled: true` from `SPATIAL_DEFAULTS` (override cannot store a dead `false`). | `tests/unit/w1-run-config-detail.test.ts` spatial assertions now include `resolveSpatialConfig({zonesEnabled:false,gridEnabled:false})`; `createRun honours livestockDetail and pins zones and grid on`; probe `bun /tmp/det_fix_probe.ts` confirmed stored `{cellM:1, zonesEnabled:true, gridEnabled:true}`. |
| F7 | INFO | **Implemented and verified** | `src/farmbench/engine/facade.ts#restoreRun` fills the single-mode `runConfig` (including `weatherSeed = options.seed`) when a restored legacy snapshot omits the whole block. | `tests/unit/engine/facade.test.ts` new case `migrates legacy snapshots that omit the runConfig block`; probe `bun /tmp/det_fix_probe.ts` reported restored `runConfig` equal to a fresh run's. |

### Behaviour changes introduced

- `createRun({ livestockDetail })` and `resolveRunConfig(catalog, { livestockDetail })` now honour the selection instead of silently forcing `individual`.
- A direct `runTick` caller with a non-empty system list must pass `expected` or `allowPartialSystems: true`; custom partial ticks are no longer silent.
- `resolveSpatialConfig` ignores `zonesEnabled`/`gridEnabled` overrides and always stores the single-mode `true` values.
- `restoreRun` no longer leaves a legacy snapshot without `runConfig` to fall back to `herd`/`farmbench` physics on the next tick.
- The three ordering sites use code-unit collation; observable ordering is unchanged for the current ASCII ids.
