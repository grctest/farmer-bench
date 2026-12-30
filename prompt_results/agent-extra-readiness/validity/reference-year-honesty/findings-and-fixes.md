# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md`.
Evidence classes: `source-verified` (file/symbol + live-caller chain) and `runtime-probed` (fixed-seed probe output under `probes/`).

## What passes

- **The drift check is honest at the attempt level.** `scripts/check-reference-year.ts` compares `finalHash`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots` and `profitable` per seed against a fresh dispatcher run, and fails with per-field problems. A numeric-only mismatch with a consistent `profitable` boolean fails (`probes/probe-boolean-only.seed1.out`).
- **No minimum-profit floor.** All three committed seeds are unprofitable and `profitabilityFloorProblems` reports no problems for them; it only flags inconsistent `profitable` flags (`probes/probe-profitability-floor.seed1.out`).
- **Recomputation is not cosmetic.** `computeReferenceAttempts` derives every number from `runScriptedFarmYears(seed, 1, 'dispatcher', …)`, not from an assertion, and the check is a hard release step (`scripts/release.ts:188`).
- **The artifact is parsed, not trusted.** `parseReferenceArtifact` rejects bad shape, duplicate seeds, bad seals and missing fields (`probes/probe-orientation.seed1.out`).
- **V5 is wired and fails closed.** `createProductionVerifiers` recomputes `ReferencePolicyEvidence` from the artifact and V5 rejects a matching failure if the verifier is missing or the numbers disagree (`probes/probe-v5-gate.seed1.out`).

## Findings

### F0 — High — the committed reference-year artifact is stale and fails its own drift check

- **Evidence class:** `runtime-probed` (`probes/probe-recompute.seed1.out`, `probes/probe-drift-check.seed1.out`).
- **Symbol / callers:** `docs/reference/scripted-year-baseline.json` vs `scripts/reference-year-common.ts#computeReferenceAttempts` → `scripts/check-reference-year.ts:119`.
- **Observed seed-1 divergence (1,460 ticks, `allFields: true`):**

  | Field | committed | fresh recompute |
  |---|---|---|
  | `openingNavCents` | 35110638 | 22178500 |
  | `terminalNavCents` | 12064668 | 9068938 |
  | `profitCents` | -23045970 | -13109562 |
  | `finalHash` | `362bcd64…` | `2ec0a165…` |
  | `outcome` / `profitable` / `harvestedCropLots` | completed / false / 0 | completed / false / 0 |

  Feeding the fresh attempt through the verbatim comparison block of `scripts/check-reference-year.ts` exits 1 with `finalHash drift`, `openingNavCents drift`, `terminalNavCents drift` and `profitCents drift`. A bare `createRun({seed:'1'})` + `scoreFarmRun` also reports opening NAV `22,178,500`, confirming the fresh value. The artifact was last committed 2026-11-30 while engine/catalog changes continued through 2026-12-28.
- **Fix:** regenerate the committed artifact with `bun run reference:year` after reviewing the physics/catalog change, then confirm `bun run reference:check` exits 0. If a physics change intentionally moved the baseline, the regenerated file must be reviewed and committed in the same change.

### F1 — Medium — V5 `ReferencePolicyEvidence` is artifact-derived, never driver-derived

- **Evidence class:** `source-verified` + `runtime-probed` (`probes/probe-v5-gate.seed1.out`).
- **Symbol / callers:** `src/farmbench/validity/reference-artifact.ts:33` `referencePolicyEvidenceFromArtifact` ← `src/farmbench/validity/production-verifiers.ts:142` `createProductionVerifiers` → `verifyReference` (`:184`) → `src/farmbench/validity/gates.ts:1049` `evaluateReference` → `V5` (`gates.ts:630`).
- **Problem:** the function reads `docs/reference/scripted-year-baseline.json` and recomputes aggregate facts from it. It verifies internal arithmetic (`terminal - opening === profit`), `profitable === profit > 0`, `outcome === 'completed'`, and an `attemptsHash` over `{seed, finalHash}` — but never re-runs the driver and never verifies `artifactHash`. A hand-edited artifact that is internally consistent plus matching operator `v5` evidence passes V5 and the strict release profile; only `scripts/check-reference-year.ts` catches driver drift.
- **Fix:** in `reference-artifact.ts#referencePolicyEvidenceFromArtifact`, first parse through `parseReferenceArtifact` (or check `artifactHash === canonicalHash(content)`) and fail closed when the seal is missing or wrong. Longer term, reuse the release step's recomputed attempts (e.g. write `reference:check` output to `dist/` and have `--collect` feed the recomputed V5 instead of an operator-supplied section).

### F2 — Medium — the 1-cent profitability floor helper is dead code in the check

- **Evidence class:** `source-verified` + `runtime-probed` (`probes/probe-profitability-floor.seed1.out`).
- **Symbol / callers:** `scripts/reference-year-common.ts:191` `profitabilityFloorProblems` ← `scripts/check-reference-year.ts:164` (called on `attempt` from `expected.attempts`, i.e. **recomputed** attempts).
- **Problem:** `src/farmbench/engine/scoring.ts:1470` defines `profitable: profitCents > 0` (integer cents). Therefore for recomputed attempts `profitable === (profitCents >= 1)`, so both branches of `profitabilityFloorProblems` are unreachable. The documented "1-cent published floor" does not police anything; the actual enforcement is the separate `recorded['profitable'] !== attempt.profitable` comparison.
- **Fix:** apply the helper to the recorded attempts (`committed.find(seed)` entries) before/alongside the numeric compare, or delete the helper and describe the `profitable` field comparison as the enforcement. In either case update `lat.md/validity-evidence.md#Baselines`, which currently describes the floor as the enforcement mechanism (F7).

### F3 — Medium — reference-year status is invisible to the agent surface and to `validity-gates.ts`

- **Evidence class:** `source-verified` + `runtime-probed` (`probes/probe-wiring.seed1.out`).
- **Symbol / callers:** `src/farmbench/tools/registry/observe.ts:385` `get_validity_status` returns gate ids + publication command only; `scripts/validity-gates.ts` never imports `scripts/check-reference-year.ts`; the only place the drift verdict surfaces is console output + exit code of `reference:check` (and the `reference-check` release step in `scripts/release.ts:188`).
- **Problem:** an agent playing the season, or an operator reading the validity collection JSON, cannot see whether the reference year is currently honest/sealed/drifting. V5 evidence is only as fresh as the operator-supplied `--base`.
- **Fix:** add a read-only `referenceYear` block to the `get_validity_status` payload (e.g. `{ present, sealed, years, attempts, profitable, harvestedCropLots, attemptsHash }` from `referencePolicyEvidenceFromArtifact`) and include a `referenceCheck` status/verdict in `scripts/validity-gates.ts --collect` output (run the check or cite its artifact).

### F4 — Low — the committed artifact is unsealed and its ruleset metadata is stale

- **Evidence class:** `runtime-probed` (`probes/probe-orientation.seed1.out`).
- **Symbol / callers:** `docs/reference/scripted-year-baseline.json` (no `artifactHash`, `ruleset: "standard"`); `scripts/reference-year-common.ts:115` `parseReferenceArtifact` accepts an absent seal and does not compare `ruleset`/`difficulty`; `scripts/check-reference-year.ts` never compares `ruleset`/`difficulty`; `scripts/reference-year.ts:79` always writes a seal and `resolvedRunConfig.rulesetId`.
- **Problem:** the checked-in artifact cannot be tamper-detected by the seal, and it claims a `ruleset` that no longer matches the generator's resolved ruleset. Only a full driver recomputation detects content changes.
- **Fix:** regenerate the artifact (`bun run reference:year`), make `parseReferenceArtifact` require `artifactHash` once committed artifacts are sealed, and add `ruleset`/`difficulty` to the drift comparison (or explicitly record an accepted legacy-ruleset constant with a version bump).

### F5 — Low — duplicated recompute path can diverge from the generator

- **Evidence class:** `source-verified`.
- **Symbol / callers:** `scripts/check-reference-year.ts:54` `boundedReferenceAttempts` duplicates the loop in `scripts/reference-year-common.ts:33` `computeReferenceAttempts` (same `REFERENCE_SEEDS`, `runScriptedFarmYears`, `allFields: true`).  
- **Problem:** any change to one loop (options, years, fields) silently desynchronises partial checks from full checks/generator.
- **Fix:** give `computeReferenceAttempts` an optional seed slice (e.g. `computeReferenceAttempts({ seeds: REFERENCE_SEEDS.slice(0, limit) })`) and call it from both paths.

### F6 — Low — `harvestedCropLots` is structurally zero and cannot discriminate drift

- **Evidence class:** `runtime-probed` (`probes/probe-orientation.seed1.out`).
- **Symbol / callers:** `src/farmbench/runner/scripted.ts:414` computes `harvestedCropLots`; all three committed attempts are `0`; `scripts/check-reference-year.ts:209` compares the field.
- **Problem:** the field is recorded and compared, but a value always equal to 0 provides no drift signal (already acknowledged in `lat.md/validity-evidence.md#Baselines`), and a regression that silently drops harvests would be invisible.
- **Fix:** publish at least one reference seed that crosses a harvest/sale boundary so the field is non-zero, or add a dedicated fixture that exercises a harvested lot in the reference-year comparison.

### F7 — Low — docs overstate the floor helper's role

- **Evidence class:** `source-verified`.
- **Problem:** `lat.md/validity-evidence.md#Baselines` says `PUBLISHED_PROFITABILITY_FLOOR_CENTS` "makes a published `profitable: true` flag fail closed if recomputed profit is below the floor". In code that behaviour is produced by `recorded['profitable'] !== attempt.profitable`, not by the floor helper (see F2).
- **Fix:** update the doc to name the field comparison, or fix the helper per F2.

### F8 — Low — `collectPartialReferenceEvidence` is published but has no production caller

- **Evidence class:** `source-verified` (identifier search across `src/`, `scripts/`, `tests/`).
- **Symbol / callers:** `src/farmbench/validity/reference-sample.ts:183` `collectPartialReferenceEvidence` is re-exported by `src/farmbench/public/ops-validity.ts:106` (and therefore the public entry point) but has **no caller** in `src/` or `scripts/`; the only references are its own module and `tests/unit/validity/reference-attestation.test.ts`. `resolveReferenceSampleGate` (`:143`) is reachable only through it.
- **Problem:** the partial reference attestation described in `lat.md/validity-evidence.md#Baselines` is not wired into any release step, validity gate, or CLI. It is an unused public helper — a published API that cannot change a decision (the prompt's "published helper with no caller" defect).
- **Fix:** either call it from `scripts/check-reference-year.ts`/`scripts/validity-gates.ts --collect` and surface its `gate` verdict, or stop publishing it and drop the doc claim that it attests the reference artifact.

## Severity ranking

1. F0 (high) — the committed reference artifact fails its own drift check (stale baseline).
2. F1 (medium) — V5 can pass a driver-divergent but self-consistent artifact.
3. F2 (medium) — the published-floor helper cannot fire.
4. F3 (medium) — the reference-year verdict is invisible to the agent/validity surface.
5. F4 (low) — unsealed committed artifact and stale ruleset label.
6. F5 (low) — duplicated recompute logic.
7. F6 (low) — non-discriminating harvested-lot field.
8. F7 (low) — doc/code mismatch on the floor.
9. F8 (low) — `collectPartialReferenceEvidence` published with no caller.

## Overall verdict

**Fail on the shipped baseline, pass on the mechanism.** The reference-year honesty loop is real — numeric fields are genuinely recomputed from the seed via the dispatcher, compared field by field, and no profitability floor is enforced — but the committed `docs/reference/scripted-year-baseline.json` is stale and the check reports NAV/profit/finalHash drift for seed 1, so the tree currently fails `bun run reference:check`. V5 is artifact-only, the 1-cent floor helper is dead, and the verdict is not exposed to the agent/validity surface.

