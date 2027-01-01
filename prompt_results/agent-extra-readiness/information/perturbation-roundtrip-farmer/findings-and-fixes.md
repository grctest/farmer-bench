# Findings and fixes

Severity-ranked findings for the perturbation round-trip audit, re-derived
from the current tree on 2026-12-29. Each finding cites either a
file/symbol pair with its live caller chain or a fixed-seed probe output.

---

## H1 — Profile-parity verification is not implemented or wired, and the gate memoizer drops its arguments

**Severity: High.** Independent verification of baseline-vs-renamed canonical
state cannot run in production; a naive verifier would even pass a mismatch.

**Evidence**

- `src/farmbench/validity/gates.ts#ValidityVerifiers` (lines 145–160) declares
  `verifyProfileParity(baselineHash, perturbedHash): boolean`.
- `src/farmbench/validity/gates.ts#evaluateDisclosure` (lines 771–809) calls it
  and defaults `requireProfileParity = true`, so V12 fails closed when it is
  missing.
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (lines 166–187) constructs the production `ValidityVerifiers` object without
  `verifyProfileParity`.
- No implementation of `verifyProfileParity` exists anywhere else in `src/`;
  no caller constructs `ValidityEvidence.disclosure.profile`.
- `src/farmbench/validity/gates.ts#memoizeVerifiers` (lines 545–562) wraps
  every function-valued hook in `() => value()`, discarding arguments.
- Probe: `probes/probe-04-profile-parity-gate.seed1.out` records
  `"received": [null, null]` for a verifier supplied with
  `baselineHash: "h-base"` and `perturbedHash: "h-other"`; the mismatch case
  returned `"pass": true` because the equality checker saw
  `undefined === undefined`.

**Impact:** V12's "Seed disclosure and prompt parity" gate cannot validate the
perturbation round trip on the release path. The same wrapper also drops
`verifyArchive(runId)` (called at `gates.ts` line 1012) and returns `null`,
which is a broader verifier bug outside this prompt's lens but directly in the
same gate family.

**Fix**

1. In `src/farmbench/validity/gates.ts#memoizeVerifiers`, only memoize
   zero-argument hooks. Pass argument-taking hooks through, or memoize by
   argument key:

   ```ts
   // verifyArchive: memoize per runId
   // verifyProfileParity: memoize per `${baselineHash}\0${perturbedHash}`
   ```

2. In `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`,
   add a `verifyProfileParity` implementation that compares recomputed
   canonical hashes (re-read persisted run states and recompute `stateHash`, or
   re-run the fixed-seed probe) and returns `true` only when both are present
   and equal.
3. In the season/validity evidence assembler, populate
   `ValidityEvidence.disclosure.profile` with the two independently recomputed
   hashes rather than operator-supplied literals.
4. Add unit tests for: supplied verifier receives both hashes; mismatch fails;
   missing verifier fails; `verifyArchive` receives the run id.

**Live-caller chain for the relevant symbols:**
`evaluateValidityGates` (gates.ts:568) → `evaluateDisclosure` (gates.ts:771)
→ `verifyProfileParity`; and `createProductionVerifiers` → release/season
publication paths.

---

## H2 — The public `run` CLI cannot exercise the perturbation round trip for deterministic drivers

**Severity: High.** The prompt's requested `run --seed 1 --perturbation ...`
comparison is vacuous without a live model.

**Evidence**

- `src/farmbench/cli/commands/run.ts#runRunCommand` (lines 276–340):
  - `scripted_farm_year` passes `{ observability, transformState }` to
    `runScriptedFarmYears`; it never passes `perturbation` (lines 318–329).
  - `src/farmbench/runner/scripted.ts#ScriptedRunOptions` (lines 147–160) has
    no `perturbation` field.
  - `noop_loop` passes `perturbation` to
    `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`, but
    that runner only stamps provenance and loops on `end_phase`/`end_day`
    (lines 60–110), with no prompt build and no `translatePerturbedCall`.
  - Only `--driver ai` forwards `--perturbation` to `runSeasonCli`
    (`run.ts` lines 250–260), which requires a provider/model.
- `lat.md/providers.md#Fidelity and perturbation` presents the profile as a
  provider-boundary interface; the deterministic CLI path is not that
  boundary.

**Impact:** a user or benchmark runner who follows the CLI instruction cannot
observe any translated call or state difference attributable to perturbation.

**Fix**

1. Add `readonly perturbation?: PerturbationProfileId` to
   `ScriptedRunOptions` and pass it through `runScriptedFarmYears` to the
   scripted session / dispatch path.
2. Add a deterministic scripted provider driver (or a `run` subcommand) that
   emits the perturbed tool names and runs the pair at a fixed seed, printing
   `stateHash`, `navCents`, and read-tool hashes for both profiles.
3. In `run.ts`, forward `resolvedPerturbation` to the scripted branch and
   reject/annotate deterministic paths that receive a perturbation they cannot
   apply.

**Live-caller chain:** `runRunCommand` → `runScriptedFarmYears` /
`runDispatcherNoopYears`; both are direct CLI entry points.

---

## H3 — Renamed prompt names are inconsistent, and the truncation marker is corrupted

**Severity: High (interface correctness / model confusion).**

**Evidence**

- `src/farmbench/providers/prompt.ts#buildDayPrompt` builds
  `Available tools: <names> (+<N> more in native schemas).` (lines ~657–666).
- `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (lines
  231–238) matches the whole line, splits on `, ` and passes every chunk to
  `perturbedToolList`, including the final `last_tool (+320 more in native schemas)`
  chunk.
- `src/farmbench/providers/prompt.ts#renderCoreToolSignatures` (lines
  1002–1043) renders canonical names from `CORE_TOOL_ARGUMENTS` and never
  applies the profile.
- `PROMPT_TEMPLATE_LINES` and observation alert `enablingTool` values are
  canonical under `renamed`.
- Probes:
  - `probes/probe-03-prompt-surface.seed1.out`:
    `availableLineTail: "… store_grain (+320 more in native schemas)_v2."`,
    `corruptedMoreMarker: true`, `plant_field_canonical_in_core: true`,
    `plant_field_renamed_in_core: false`.
  - `probes/probe-01-roundtrip-provider-day.seed1.out`: `enablingTools` are
    canonical (`repair_machine`, `manage_livestock`, …) under both profiles.

**Impact:** an agent sees canonical and renamed names together, is given a
malformed tail for the tool list, and can ignore the alias surface entirely.
Because `canonicalToolName` is permissive, canonical calls still succeed,
hiding the issue from naive state-parity tests.

**Fix**

1. Build the available-tool list as structured names and append the
   `(+N more …)` marker after the alias mapping, or have
   `applyPromptPerturbation` split the marker off before calling
   `perturbedToolList`.
2. Add `visibleToolName(name, perturbation)` and apply it inside
   `renderCoreToolSignatures`, template tool references and prompt-side alert
   projection (`enablingTool`). Keep state and observation builders canonical.
3. Add a probe/test asserting: (a) every tool name in the final prompt is
   either a visible alias or a clearly-marked non-tool phrase; (b) the
   `(+N more …)` marker is intact.

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` →
`applyPromptPerturbation`/`renderCoreToolSignatures`; `playBriefing` →
`buildDayPrompt`.

---

## M1 — Successful provider rounds drop alias→canonical translation evidence

**Severity: Medium.** The state is correct, but the audit record of the
translation is lost on normal runs.

**Evidence**

- `src/farmbench/providers/session.ts#runProviderDay` computes
  `toolCallTranslations` at lines 1129–1136.
- It is spread into the transcript entry only in the batch-error branch
  (lines 1254–1272). The success entry (lines 1300–1330) has
  `toolCalls: toolNames` but no `toolCallTranslations`.
- `probes/probe-01-roundtrip-provider-day.seed1.out`: the renamed adapter
  emitted `order_input_v2`, … and the transcript recorded canonical
  `order_input`, … with `toolCallTranslations: []`.

**Impact:** a transcript consumer cannot tell that a `_v2` call was translated
on the successful path, contradicting the comment at session.ts lines 1130–1132
("so the translation is visible to the transcript instead of being dropped").

**Fix:** add the same conditional spread used in the error branch to the
success transcript entry.

**Live-caller chain:** `executeAttempt` → `runProviderDay` → transcript
persistence; pinned by probe 1.

---

## L1 — Renamed profile also accepts un-suffixed canonical names

**Severity: Low (design strictness, not state corruption).**

**Evidence:** `src/farmbench/runner/perturbation.ts#canonicalToolName`
(lines 119–134) returns the name unchanged when the suffix is absent; probe 1
shows canonical calls also dispatch successfully under `renamed`.

**Impact:** the renamed profile cannot detect an agent that ignores the renamed
tool list; however, it does not change canonical state.

**Fix (if strictness is intended):** under the `renamed` profile, reject
un-suffixed agent-supplied call names (while still accepting internal
dispatcher calls), returning `UNKNOWN_TOOL` or a dedicated
`ALIAS_REQUIRED` code. Alternatively document the permissive behavior as
intentional.

---

## L2 — `units` hectare translation is keyed to undeclared argument names

**Severity: Low (not a renamed-round-trip defect).**

**Evidence:** `src/farmbench/runner/perturbation.ts#translateMetricAreas`
(lines 152–175) only maps `area_hectares` / `areaHectares`; no live tool schema
declares those keys, and the `units` prompt hint says to submit `acres`.
`displayAreaFields` does convert displayed area fields.

**Fix:** align the input convention with the declared schema (e.g. accept
`acres` when `areaUnit === 'hectares'` is paired with an explicit unit hint, or
publish and document declared hectare fields).

---

## Related observations (not scored as independent findings)

- `scripts/unused-exports-baseline.json` lists
  `src/farmbench/runner/perturbation.ts:displayArea` and
  `perturbedParameterOrder` as unused, but both have live callers
  (`displayAreaFields`, `renderCoreToolSignatures`). The baseline is stale.
- `src/farmbench/validity/gates.ts#memoizeVerifiers` also breaks
  `verifyArchive`'s `runId` argument (see H1); this affects V3 as well as V12.

---

## Summary table

| ID | Severity | Area | Summary |
|---|---|---|---|
| H1 | High | Verifier | No production `verifyProfileParity`; memoizer drops verifier args |
| H2 | High | CLI reachability | Deterministic `run` drivers cannot exercise perturbation |
| H3 | High | Prompt surface | Mixed canonical/renamed names; corrupt `(+N more …)` marker |
| M1 | Medium | Evidence | Success transcript omits `toolCallTranslations` |
| L1 | Low | Profile strictness | Canonical names accepted under `renamed` |
| L2 | Low | Units profile | Undeclared hectare argument keys |

---

## Implementation status

Implemented and verified against the current tree (implementation pass).

| ID | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| H1 | High | **Implemented and verified** | `src/farmbench/validity/gates.ts#memoizeVerifiers` (argument-taking hooks passed through); `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (adds `verifyProfileParity`, recomputes both persisted snapshot hashes via `recomputeProfileParityHashes` / `readPersistedStateHash`, exposes `ProductionVerifierResults.profileParity`, and adds a parity check in `productionVerifiersSatisfied`); `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` / `#verifierInputFromArgs` (populates `disclosure.profile` from recomputed hashes; adds `--profile-baseline-run` and `--profile-perturbed-run`); `src/farmbench/cli.ts` help | `probes/probe-04-profile-parity-gate.seed1.ts` re-run: supplied verifier now receives `["h-base","h-other"]` and the mismatch returns `pass:false`; `tests/unit/validity/profile-parity-verifier.test.ts` 4/4 pass (memoized args, missing verifier fails closed, archive id passed, production snapshot recomputation matches/mismatches) |
| H2 | High | **Implemented and verified** | `src/farmbench/runner/scripted.ts#ScriptedRunOptions` (`perturbation`) and `#perturbedScriptedInvoker` (emits aliases, translates back); `src/farmbench/runner/perturbation-roundtrip.ts` (new deterministic provider-day driver); `src/farmbench/cli/commands/run.ts#runRunCommand` (`--driver scripted_provider`, forwards perturbation to scripted_farm_year, rejects non-baseline perturbation for `noop_loop`); `src/farmbench/cli.ts` help | CLI `run --driver scripted_provider --seed 1 --perturbation baseline` vs `renamed`: both completed, same `stateHash` `044a531923d858cd…`, same NAV `22,135,890`, same skill read hashes, renamed emitted 5 `_v2` calls with 5 recorded translations and no `_v2` in state; `run --seed 1 --perturbation renamed` (noop_loop) exits 2 with the provenance-only message; `tests/unit/runner/perturbation-roundtrip.test.ts` 3/3 pass |
| H3 | High | **Implemented and verified** | `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (splits the `(+N more in native schemas)` marker before aliasing; added `visibleToolName`); `src/farmbench/providers/prompt.ts#applyVisibleToolAliases` and `#renderCoreToolSignatures` (whole-token alias projection over template, core signatures and prompt-side alerts; state/observation builders stay canonical) | `probes/probe-03-prompt-surface.seed1.ts` re-run: `corruptedMoreMarker:false`, `plant_field_renamed_in_core:true`, `plant_field_canonical_in_core:false`, marker present; prompt scan over all schema names found 0 canonical leaks; `tests/unit/runner/perturbation-roundtrip.test.ts` and `tests/unit/providers/provider-observability.test.ts` pass |
| M1 | Medium | **Implemented and verified** | `src/farmbench/providers/session.ts#runProviderDay` successful transcript entry now spreads `toolCallTranslations` like the batch-error branch | `probes/probe-01-roundtrip-provider-day.seed1.ts` re-run: renamed transcript carries the 5 `{requested, canonical}` pairs; parity comparison remains all true; `tests/unit/providers/provider-observability.test.ts` 4/4 pass |
| L1 | Low | **Implemented and verified** | `src/farmbench/runner/perturbation.ts#translatePerturbedCall` (un-suffixed known canonical names under `renamed` map to an unknown name so `UNKNOWN_TOOL` fires; unknown names are preserved) | `tests/unit/runner/agent-surface.test.ts` perturbation test passes (canonical rejection and unknown-name preservation) |
| L2 | Low | **Implemented and verified** | `src/farmbench/runner/perturbation.ts#translatePerturbedCall` (passes the hectares hint so declared acre-named fields convert back to acres) and `#applyPromptPerturbation` units hint updated to match | `tests/unit/runner/agent-surface.test.ts` perturbation test passes (`fieldAcres: 10` hectares -> 24.711 acres) |

### Intentional behavior changes

- `--driver noop_loop` now rejects non-baseline `--perturbation` values with exit code 2 instead of silently recording provenance only. Use `--driver scripted_provider` (fast deterministic round trip) or `--driver scripted_farm_year` instead.
- Under `renamed`, agent-supplied un-suffixed canonical registry tool names now fail as `UNKNOWN_TOOL` rather than silently succeeding. Unknown names are still preserved verbatim.
- Under `units`, declared acre-named arguments are accepted in hectares and converted to canonical acres on translation; the prompt hint was updated to state this.

### Unverified by design

- Year-scale (`365`-day) parity was not re-run in this environment (same ~10–20 s/simulated-day limitation recorded in [verification.md](verification.md)). No golden/reference artifact was regenerated; none of the changes affect golden hash inputs because perturbation remains prompt/translation-boundary only.
