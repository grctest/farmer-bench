# Findings and fixes — reference-year honesty

Severity: **Critical** (a publish decision can be green while the audited contract is broken) → **High** (core honesty guarantee absent) → **Medium** (documentation/wiring defect) → **Low** (hygiene).

Every finding cites a live-caller chain or an observed `--seed 1` / script probe. All probes used a byte-verified stable snapshot of the workspace (artifact md5 `ac4a0e533101a923d7e08e5085d6aa57`); tampered artifacts were restored to that md5.

---

## F-01 (Critical) — Reference-year drift verdict gates no release decision

**Finding.** `scripts/check-reference-year.ts` is the evidence path, but its result is only console output plus `process.exit(1)` (lines 62-71). It is never consumed by a gate. `scripts/validity-gates.ts` does not import it; its V5 slot is `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (line 110) = `{ ticks, navCents, viable }`, checked by `evaluateReference` (lines 387-400) for `ticks === 1460`, finite NAV and `viable` — not for artifact drift. `scripts/release.ts#runReleaseWorkflow` (`RELEASE_COMMANDS`, lines 28-41) runs 9 steps and neither `reference:check` nor `validity:gates`.

**Evidence.**
- Live chain with dead supplier: `gates.ts#ReferencePolicyEvidence` → `ValidityEvidence.v5` (line 156) → `evaluateValidityGates` (line 214) → `validityReleaseReport` (line 241). The only writer is `src/farmbench/validity/evidence.ts:67-69` (`v5: input.referencePolicy`); no caller anywhere in the tree passes `referencePolicy`, and `collectAutomatedValidityEvidence` (lines 108-130) populates only V6/V7/V9.
- Probe `runReleaseWorkflow` with injected runner: `{ ok:true, commandCount:9, includesReferenceCheck:false, includesValidityGates:false }`.
- Probe `validity-gates.ts --self-check`: `V5 "Farm feasibility" pass:false, "required evidence was not supplied"`, while top-level `pass:true` and `release.publishable:false`.

**Fix.**
1. Add `referenceYear?: { seeds: readonly string[]; driftFree: boolean; recomputed: readonly …[]; profitableSeeds: number }` to `src/farmbench/validity/gates.ts#ValidityEvidence` and evaluate it in `evaluateValidityGates` (fold into V5 or add V10) so artifact drift fails closed.
2. Populate it in `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` via `computeReferenceAttempts()` + `readReferenceArtifact()` — this is the missing live caller for both helpers.
3. Add `{ name:'reference-check', command:['bun','run','reference:check'] }` and `{ name:'validity-gates', command:['bun','run','validity:gates','--collect'] }` to `scripts/release.ts#RELEASE_COMMANDS`, and add both to `scripts/release-check.ts#REQUIRED_SCRIPTS` with an execution check rather than a string-presence check.

---

## F-02 (High) — Committed artifact is parsed, not validated

**Finding.** `scripts/reference-year-common.ts#readReferenceArtifact` (lines 62-67) is `JSON.parse(readFileSync(...)) as Record<string, unknown>` — no schema validation. `check-reference-year.ts` validates only `kind`, `years`, `attempts` array/length and per-seed fields; `schemaVersion`, `driver`, `ruleset`, `days`, `allFields` and `seeds` are ignored, and duplicate seeds are not rejected.

**Evidence.** Probe: header tampered to `schemaVersion=99, driver='noop_loop', ruleset='realism_v1', days=1, allFields=false, seeds=['9','9','9']` with valid attempts → `Reference year verified (3 seeds, 1 fields).` EXIT=0. Probe: malformed JSON → uncaught `SyntaxError: JSON Parse error` at `check-reference-year.ts:7`. Live chain: `check-reference-year.ts:7` → `readReferenceArtifact` → `JSON.parse`.

**Fix.** In `scripts/reference-year-common.ts`, export a TypeBox/Ajv `ReferenceYearArtifactSchema` (or explicit guards) covering all header fields plus the seven attempt fields; make `readReferenceArtifact(): ReferenceYearArtifact` validate and throw `FarmBenchValidationError` on failure. Index attempts in a `Map` keyed by `seed`; reject duplicates, extra and missing seeds. Add a regression probe that flips each header field and expects non-zero exit.

---

## F-03 (High) — No profitability floor; no reference year is profitable (deliberate, but blocking)

**Finding.** `scripts/check-reference-year.ts` never asserts `profitCents >= 0` or `profitable === true`; `lat.md/validity-evidence.md#Baselines` explicitly says no floor is enforced because economics do not clear one. The committed artifact has profitCents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), all `profitable:false`, one harvested lot each.

**Evidence.** Baseline probe passes (EXIT=0) with all three unprofitable seeds; `reference-year.ts` probe printed `0/3 profitable`; `run --driver scripted_farm_year --seed 1` settled terminal NAV `20951406` vs opening `26586000`.

**Fix.** Keep the honest disclosure, but after the documented yield/fixed-cost calibration work add a published floor: assert `profitCents > 0` for the reference seeds in `scripts/check-reference-year.ts`, surface it through the F-01 gate, and regenerate only via the reviewed `bun run reference:year` path. Do not pick arbitrary constants; the docs correctly classify this as external-data work.

---

## F-04 (Medium) — Documentation contradicts the committed artifact and understates the check

**Finding.** `lat.md/validity-evidence.md#Baselines` says the shipped script "is profitable on one of the three seeds" and, later in the same paragraph, that the regenerated reference is "unprofitable on all three seeds". `lat.md/scripts-and-tooling.md#Static type and module gates` says `check-reference-year.ts` "fails on hash, outcome or profitability drift", omitting the four numeric fields it actually compares.

**Evidence.** Artifact + recompute probe: all three `profitable:false`. `check-reference-year.ts:46-58` compares openingNavCents, terminalNavCents, profitCents, harvestedCropLots; tamper probe produced four explicit numeric drift lines.

**Fix.** Replace the stale profitable sentence; rewrite the scripts doc to list all seven compared fields and to state that no floor is enforced. Add a doc-completeness check to `scripts/methodology-check.ts` tying the field list to `computeReferenceAttempts`.

---

## F-05 (Medium) — `ReferencePolicyEvidence` has no live supplier (V5 always fails closed)

**Finding.** `ReferencePolicyEvidence` is exported by `gates.ts` and re-exported by `src/farmbench/public/ops-validity.ts`, and is wired into `ValidityEvidence.v5`, but no caller supplies `referencePolicy` to `buildValidityEvidence`/`collectAutomatedValidityEvidence`. V5 therefore never exercises real reference data.

**Evidence.** Repo-wide search found occurrences only in `gates.ts` (type, slot, `evaluateReference` parameter) and `evidence.ts` (input field and `v5: input.referencePolicy`). Probe `--self-check`: `V5 pass:false, "required evidence was not supplied"` while V6/V7/V9 pass.

**Fix.** Either supply V5 from the reference-year evidence added in F-01 (preferred — make `ticks = REFERENCE_TICKS`, `navCents` from the recomputed terminal NAV, `viable` from the recomputed outcome) or explicitly document that V5 is reserved and gate publication on the new `referenceYear` section instead. Remove the unused re-export if the type is not wired.

---

## F-06 (Low) — Reference evidence generation is non-atomic and unguarded

**Finding.** `scripts/reference-year.ts:24-25` writes the committed artifact with plain `writeFileSync`; there is no `--check` mode, no atomic rename and no enforced review trailer, despite docs saying regeneration follows a reviewed physics change.

**Evidence.** Live call chain `reference-year.ts:10 → computeReferenceAttempts → writeFileSync`; regeneration probe rewrote the file in place (md5 stayed identical, but the mechanism permits partial/corrupt writes). `scripts/check-reference-year.ts:66` only prints "review the change".

**Fix.** Use `src/farmbench/persistence/atomic-write.ts#writeFileAtomic`; add a `reference:update` gate analogous to `scripts/check-golden-updates.ts` requiring a commit trailer and changelog comparability note; correct the misleading "1 fields" log (it prints `years`), e.g. "1 year, 3 seeds, allFields=true".

---

## F-07 (Low) — Drift check is not on the public tool/CLI surface

**Finding.** No dispatcher tool or `farmbench` subcommand exposes the reference-year verdict; an agent can run `get_observation` and tools but cannot ask for a structured drift status.

**Evidence.** Dispatcher probe: `get_observation` ok, four `end_phase` calls yielded `["OK","OK","OK","PHASE_NOT_ALLOWED"]`; the check is reachable only via `bun run reference:check`. Release probe confirms no CLI command wraps it.

**Fix.** Add `farmbench reference-year check` that returns JSON `{ seed, driftFree, comparedFields, problems }` through `src/farmbench/cli.ts#runCli`, backed by the validated reader from F-02, so agents and CI consume the same structured verdict as the gate.

---

## Verified working (no fix required)

- **Independent recompute is real**: `computeReferenceAttempts` derives all seven fields from `runScriptedFarmYears(seed, 1, 'dispatcher', …, {allFields:true})`; only two live callers (`reference-year.ts:10`, `check-reference-year.ts:8`); probe matched all three committed attempts exactly.
- **Numeric honesty**: mismatched NAV/profit/lot values with a consistent `profitable` boolean fail with four drift lines; a flipped boolean alone also fails (Stage 6).
- **Settlement is live**: seed-1 dispatcher/CLI probe posted real crop sale revenue (439,926¢), egg and livestock lot collections, and terminal NAV `20951406` matching the artifact.
- **Deterministic regeneration**: `bun scripts/reference-year.ts` reproduced a byte-identical artifact (md5 `ac4a0e53…`).
