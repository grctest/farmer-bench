# Findings and fixes

Audit of the baseline-recompute lens, 2026-12-29. Severity is about "can a release ship with a broken/unverified baseline", not about farm profitability.

| # | Severity | Finding |
|---|---|---|
| F1 | **Critical** | Committed seed-1 baseline no longer reproduces; strict gate is permanently red |
| F2 | **High** | Baseline recompute is unobservable: no agent surface, no persisted artifact, no evidence section |
| F3 | **High** | Baseline gate is opt-in at publication; standalone `farmbench publish` can be `allowed` without it |
| F4 | **Medium** | `parseBaselineGateInput` drops `engineVersion`/`days`; callers recompute at 365 regardless |
| F5 | **Medium** | `compareBaselines` and `heuristicBeatsBaseline` have no live caller (doc-named, allowlisted) |
| F6 | **Medium** | One full-year recompute takes ~38 min; the 3-row gate ≈ 2 h with no caching |
| F7 | **Low** | Docs never name the committed seed or drivers; only the source constant does |
| F8 | **Low** | `finalHash`/`outcome` parsed with no shape check (empty string / arbitrary text accepted) |
| F9 | **Low** | Gate recomputes `survivalist` for every supplied seed, even unreferenced ones |
| F10 | **Low** | `HEURISTIC_NAV_TOLERANCE_CENTS = 1` undocumented in `lat.md` |

---

## F1 — Critical — committed baseline fixture is stale (release permanently blocked)

**Evidence (`runtime-probed`, `--seed 1`):**
`runLifecycleDriver('null', '1', 365)` returned
`{ navCents: 4_249_496, finalHash: '3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d', outcome: 'bankrupt' }`
while `src/farmbench/validity/baselines.ts:110-133` (`COMMITTED_BASELINE_GATE_INPUT`) pins
`{ navCents: 12_083_605, finalHash: '26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf', outcome: 'completed' }`.
None match. The gate returns `pass: false` and `scripts/validity-gates.ts:734` returns exit 1, so `scripts/release.ts:143-159` blocks the release at the `validity-evidence` step.

**Live-caller chain:** `scripts/release.ts:143-159` → `scripts/validity-gates.ts:648-666` → `src/farmbench/validity/baselines.ts:245-291` (`evaluateRecomputedBaselineReleaseGate`) → `runLifecycleDriver` (`src/farmbench/runner/lifecycle-drivers.ts:896`).

**Why it went stale:** the constant carries no `engineVersion`/`days`/`generatedAt`; `scripts/baseline-emit.ts:15-21`'s default output (`docs/reference/committed-baselines.json`) is not committed; the only test (`tests/unit/validity/recompute.test.ts:317-383`) uses `days: 1` and an injected heuristic.

**Fix (file/symbol):**
- Re-emit from the current engine: `bun run scripts/baseline-emit.ts --seed 1 --out docs/reference/committed-baselines.json`.
- Change `src/farmbench/validity/baselines.ts:110` to load the pinned artifact (or add a `scripts/check-baseline-drift.ts` step that re-derives the constant at `--days 1` in fast CI and a scheduled full-year re-pin).
- Record `engineVersion`, `days` and `generatedAt` in `COMMITTED_BASELINE_GATE_INPUT` and in the emitted file.

## F2 — High — recompute evidence is unobservable / unpersisted

**Evidence (`source-verified`):**
- `src/farmbench/tools/registry/observe.ts:385-420` (`get_validity_status`) returns gates/strict-profile/authority/provenance — no baseline.
- `src/farmbench/engine/observe.ts:5509` (`buildObservation`) has no baseline field.
- `src/_elysia/app/src/baseline-evidence.ts:26-43` states "no rerun artifact is persisted with a run" and always emits `state: 'not-recomputed'`.
- `src/farmbench/season/reports.ts` and `src/farmbench/season/manifests.ts` carry no baseline data.
- `src/farmbench/validity/evidence.ts` has no baseline section; only `v11.baselinePass` (`gates.ts:340`).

**Live-caller chain:** `src/farmbench/validity/baselines.ts:245` is called only from `scripts/validity-gates.ts:662` / `:422`, `src/farmbench/validity/publish-gate.ts:107` and `scripts/baseline-emit.ts:71`; none write the verdict into a run/season artifact.

**Fix:**
- Persist the `BaselineReleaseGate` on `ValidityEvidence` (new `baseline` section in `src/farmbench/validity/gates.ts#ValidityEvidence`) and have `validityReleaseReport` publish it.
- Add a `baseline` block to `get_validity_status` from the same projection as `buildBaselineEvidence`.
- Have `scripts/validity-gates.ts:713-731` also write the verdict into the season/collection artifact consumed by `evaluatePublicationGate`.

## F3 — High — baseline gate is opt-in at publication

**Evidence (`source-verified`):** `src/farmbench/validity/publish-gate.ts:103-111` only computes `baseline` when `--baseline` is present; `allowed` (line 206) therefore ignores baselines for a plain `farmbench publish --evidence x.json`. The release's `validity-publish` step (`scripts/release.ts:162-173`) does **not** pass `--baseline`; only the earlier `validity-evidence` step (`scripts/release.ts:154`) does.

**Live-caller chain:** `src/farmbench/validity/publish-gate.ts:103-111,197,206` ← `src/farmbench/cli.ts:293` (`evaluatePublicationGate(gateArgs.slice(1), environment, profile)`) and `scripts/release.ts:162-173`.

**Fix:**
- In `evaluatePublicationGate`, default to `baselinePath = 'committed'` when `--baseline` is omitted (or throw `TypeError` like it does for `--evidence`).
- Add `'--baseline', 'committed'` to the `validity-publish` command in `scripts/release.ts:162-173`.

## F4 — Medium — artifact provenance and horizon dropped

**Evidence (`runtime-probed`):** `parseBaselineGateInput({...fabricated, engineVersion: '0.0.0-fabricated', days: 1})` returned only `{ baselines, survivalistNavBySeed }` — `engineVersion` and `days` vanished. Callers then recompute at `options.days ?? 365` (`baselines.ts:252`); `src/farmbench/validity/publish-gate.ts:107` and `scripts/validity-gates.ts:662` pass no `days`.

**Fix:**
- In `src/farmbench/validity/baselines.ts#parseBaselineGateInput`, return `engineVersion?: string` and `days?: number`; extend the return type.
- In `evaluateRecomputedBaselineReleaseGate`, fail closed if `engineVersion !== ENGINE_VERSION` (`src/farmbench/version.ts`) and recompute at the parsed `days` (rejecting anything other than 365 unless explicitly allowed).

## F5 — Medium — dead published baseline helpers

**Evidence (`source-verified`, grep):**
- `compareBaselines` (`src/farmbench/validity/baselines.ts:74`) — only occurrence is its declaration; allowlisted in `scripts/unused-exports-baseline.json:219`.
- `heuristicBeatsBaseline` (`baselines.ts:53`) — called only by `compareBaselines` (line 85) and tests, so transitively dead.
- `runOperatorBaselines` (`baselines.ts:31`) — has a live caller at `scripts/baseline-emit.ts:43` but is still in the allowlist (`unused-exports-baseline.json:220`).
- `lat.md/validity-evidence.md#Baselines` documents `compareBaselines` as comparing runs and `heuristicBeatsBaseline` as checking beatability.

**Fix:** either wire `compareBaselines` into a baseline report or delete both functions and their doc sentence; drop the stale `runOperatorBaselines` allowlist entry.

## F6 — Medium — full-year recompute is ~38 min per row

**Evidence (`runtime-probed`):** `runLifecycleDriver('null', '1', 365)` took `2_301_163 ms`. The strict gate recomputes `null`, `cash_out` and `survivalist` (`baselines.ts:255-280,314`), i.e. ~2 hours per release check with no cache.

**Fix:** run the three drivers once in parallel or persist the recompute artifact keyed by `engineBuildHash` so a release can reuse an identical-build result; expose the cost in `lat.md/validity-evidence.md#Baselines`. Do not lower the horizon without updating the pinned record.

## F7 — Low — orientation gap in docs

**Evidence (`source-verified`):** `lat.md/validity-evidence.md#Baselines` never states the seed (`'1'`), the drivers (`null`, `cash_out`, `survivalist`) or the 365-day horizon used by `COMMITTED_BASELINE_GATE_INPUT`.

**Fix:** add those three facts and a link to `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` in that section.

## F8 — Low — lax claim shapes in `parseBaselineGateInput`

**Evidence (`runtime-probed` / `source-verified`):** `src/farmbench/validity/baselines.ts:179-188` only requires `typeof finalHash === 'string'` and `typeof outcome === 'string'`; `''` and `'deadbeef'` parse fine. `outcome` values are not restricted to the `FarmOutcome` vocabulary.

**Fix:** require `/^[0-9a-f]{64}$/` for `finalHash`, and restrict `outcome` to the known outcomes (`completed | bankrupt | …`).

## F9 — Low — heuristic recompute for unreferenced seeds

**Evidence (`source-verified`):** `evaluateRecomputedBaselineReleaseGate` builds `seeds` from `survivalistNavBySeed` (line 254) and recomputes a survivalist NAV for each (lines 307-331) even when no baseline row uses that seed, and `evaluateBaselineReleaseGate` only reads `survivalistNavBySeed[baseline.seed]` (line 221).

**Fix:** restrict `seeds` to seeds present in `input.baselines`.

## F10 — Low — undocumented 1-cent heuristic tolerance

**Evidence (`source-verified`):** `HEURISTIC_NAV_TOLERANCE_CENTS = 1` (`baselines.ts:104`) is used at line 324 but never spelled out in `lat.md/validity-evidence.md`.

**Fix:** document it, or make the tolerance `0` (the verified value is already used for the decision, so a tolerance buys nothing).

---

## Non-findings confirmed

- The advisory gate `evaluateBaselineReleaseGate` (which would accept fabricated claims) has **no live caller** other than the strict gate passing recomputed values (`baselines.ts:281`), so the "supplied NAV/finalHash treated as truth" seam is not reachable.
- A mismatched supplied NAV, hash, outcome or heuristic claim really does block a release (`probed`; `publish-gate.ts:206`, `validity-gates.ts:734`).
- The recompute is deterministic on a fixed seed (`probed`: `2e2fe27e…` reproduced).

