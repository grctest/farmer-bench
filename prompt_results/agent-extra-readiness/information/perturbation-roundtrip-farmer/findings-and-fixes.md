# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime "not re-probed"; all findings source-verified.

## F-12-01 (Medium, source-verified) — profile-parity verifier is not live in production

- File/symbol: `src/farmbench/validity/gates.ts#ValidityVerifiers` (`:100-125`), `#evaluateDisclosure` (`:611-651`), V12 wiring (`:540-551`); `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:97-113`).
- Why: V12 can compare baseline and renamed canonical hashes, but `verifyProfileParity` is optional and `requireProfileParity` defaults false. `createProductionVerifiers` supplies neither, and nothing requires `disclosure.profile`. A renamed run whose canonical state diverged would still publish. The doc `lat.md/validity.md:63-67` describes the verifier as if it were part of independent verification.
- Exact fix: add `verifyProfileParity` (recompute the canonical root for each profile from the stored artifacts and compare) and set `requireProfileParity: true` whenever a non-baseline perturbation is in the run knobs.
- Improved fix: the verifier alone is not enough - no producer populates `disclosure.profile` anywhere in `src/farmbench` (only `gates.ts:634-635` reads it), so turning on `requireProfileParity` without also assembling the two hashes would make V12 fail with `profileDetail: 'profile missing'` for every non-baseline run. Add the profile hashes to the disclosure evidence in the collection path (`collectAutomatedValidityEvidence`/`runCollection`) and thread the perturbation knob into `createProductionVerifiers`; otherwise keep `requireProfileParity` off and treat this as documentation-only.
- Regression: positive — two profiles with unequal canonical hashes fail V12 (`profileParity=mismatch`). Negative — equal hashes pass and unrelated gates unchanged.

## F-12-02 (Medium, source-verified) — `units` display/translation round trip is asymmetric (scope corrected)

- File/symbol: `src/farmbench/runner/perturbation.ts#displayAreaFields` (`:288-305`, `AREA_KEYS` `:274-285`) vs `#translateMetricAreas` (`:153-177`); call sites `src/farmbench/providers/session.ts:911-913` and `src/farmbench/runner/play.ts:220-225`.
- Why: display converts *every* `AREA_KEYS` value from acres to hectares while keeping the acre-named key. Translation only reverses `area_hectares`/`areaHectares`, because `unitsHint` defaults false at both call sites - and no caller anywhere passes `unitsHint=true`, so the `AREA_KEYS` reversal branch (`:167-175`) is dead in production. A model that echoes a displayed value under `acres`/`zoneAcres`/`totalAcres` submits hectares as acres (≈2.47× too small), silently changing the mutation. The prompt asks the model to do the conversion, so this is a robustness defect rather than a guaranteed failure. Display is also applied only to the observation body (`providers/prompt.ts:617`), not to tool results, memory or the transcript, so the interface line "areas are displayed in hectares" is not true for those surfaces.
- Exact fix: call `translatePerturbedCall(call, profile, profile.areaUnit === 'hectares')`, or make `translateMetricAreas` reverse the same `AREA_KEYS` set that `displayAreaFields` converts, excluding a key already derived from an explicit hectare field.
- Improved fix: do not blindly reverse every `AREA_KEYS` value: the prompt tells the model to submit acres, so a correctly converted value under `acres` would be double-converted back to hectares. Make the display unambiguous instead - render converted values under distinct hectare-named keys (e.g. `acres` -> `area_hectares`) so the existing `area_hectares` reversal is exact - or drop the display conversion and keep the model's conversion as the only transform. Either way add the same handling to `play.ts:220-225`.
- Regression: positive — a value displayed as hectares and echoed under the same acre-named key round-trips to the original acre value. Negative — an explicit `area_hectares` is converted once, not twice.

## F-12-03 (Low, source-verified) — prompt rename touches only the `Available tools:` line

- File/symbol: `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (`:233-239`).
- Why: native schemas are renamed in `providerToolsForSession` (`src/farmbench/providers/prompt.ts:1071`) and the text list here, but enabling-tool hints in alerts/notices, the core-tool argument cheat-sheet, and memory/transcript text remain canonical. The model sees two namespaces for the same tools. Dispatch still accepts canonical names (`findTool`, `registry.ts:694-699`), so this is a consistency issue, not a round-trip failure.
- Exact fix: apply the rename to every tool-name surface in the prompt (enabling tools, cheat-sheet, memory hints) or explicitly document that only the discovery line and schemas are renamed.
- Regression: positive — no bare canonical tool name appears in a renamed prompt; negative — translation still restores the canonical name before dispatch.
- Re-verified: `applyPromptPerturbation` renames only the `Available tools:` regex match (`perturbation.ts:233-239`); the cheat-sheet renders canonical names (`providers/prompt.ts:969`) and only reverses parameter order (`:961-968`). (source-verified)

## F-12-04 (Low, source-verified) — duplicated `PerturbationProfileId` unions

- File/symbol: `src/farmbench/runner/perturbation.ts:12-17` and `src/farmbench/engine/state/advanced-systems-state.ts:7-12`.
- Why: the same five-member union is declared twice (runner and engine state). Adding a profile to one without the other is a silent drift risk; the state invariant validates against a separate set (`src/farmbench/engine/state/invariants-advanced-systems.ts:49`, `:421`).
- Exact fix: have the engine state import the runner union (or a shared core type) and derive the invariant set from `PERTURBATION_PROFILE_IDS`.
- Improved fix: the engine must not import the runner (the dependency direction is runner -> engine), so put the union and the id list in a shared core/engine module (e.g. `engine/state/advanced-systems-state.ts` or `core`) and have both `runner/perturbation.ts` and the invariant derive from it. Deriving the invariant set from the shared list removes the third copy at `invariants-advanced-systems.ts:49-55`.
- Regression: positive — adding a profile to the runner table automatically satisfies state invariants. Negative — an unknown profile is still rejected.

## F-12-05 (Low, source-verified) — `reworded` replacement is unbounded substring rewriting

- File/symbol: `src/farmbench/runner/perturbation.ts#rewordPromptText` (`:215-222`), applied at `:256-258`.
- Why: each `rewordMap` key is replaced everywhere in the prompt, including inside tool names, JSON keys and memory text. An operator-supplied key that collides with structured content can corrupt the interface the model must parse.
- Exact fix: restrict rewording to prose segments, or reject keys that occur inside backticked code spans / JSON keys before applying.
- Regression: positive — a reword key that equals a tool name leaves the tool name intact. Negative — prose occurrences are still reworded.
- Re-verified: `rewordPromptText` is an unbounded `split/join` over the whole prompt (`perturbation.ts:215-222`), applied last (`:256-258`). (source-verified)

## Enhancement pass summary

| Finding | Original | Disposition | Fix assessment |
|---|---|---|---|
| F-12-01 | Medium | Confirmed (re-verified `validity/gates.ts:100-125`, `:540-551`, `:611-651`; `validity/production-verifiers.ts:97-113`) | Needs improvement (no producer for `disclosure.profile`; knob not threaded) |
| F-12-02 | Medium | Corrected scope (also `runner/play.ts:220-225`; `unitsHint` branch is dead in production) | Needs improvement (blind reversal would double-convert) |
| F-12-03 | Low | Confirmed (re-verified `perturbation.ts:233-239`; `providers/prompt.ts:969`) | Valid as written |
| F-12-04 | Low | Confirmed (re-verified `perturbation.ts:12-17`; `engine/state/advanced-systems-state.ts:7-12`; `invariants-advanced-systems.ts:49-55`, `:420-421`) | Needs improvement (engine must not import runner) |
| F-12-05 | Low | Confirmed (re-verified `perturbation.ts:215-222`, `:256-258`) | Valid as written |

Counts: confirmed 4, corrected 1, invalidated 0, new 0. Evidence classes: all source-verified; runtime not re-probed (no `--seed 1` baseline-vs-renamed hash diff was run).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-12-01 | Medium | DUPLICATE | `prompt_results/agent-extra-readiness/validity/publication-gate#F-01-03` - its scope correction reports the same unsupplied `verifyProfileParity`; `validity/production-verifiers.ts:97-113` still omits it |
| F-12-02 | Medium | OPEN | `runner/perturbation.ts:153-177` still reverses only hectare-named keys while `:288-305` converts all `AREA_KEYS`; grep confirms no `unitsHint=true` caller |
| F-12-03 | Low | OPEN | `runner/perturbation.ts:233-239` still renames only the `Available tools:` line |
| F-12-04 | Low | OPEN | Three copies remain: `runner/perturbation.ts:12-17`, `engine/state/advanced-systems-state.ts:7-12`, `engine/state/invariants-advanced-systems.ts:49-55` |
| F-12-05 | Low | OPEN | `runner/perturbation.ts:215-222` still does unbounded `split/join`, applied at `:256-258` |
<!-- closure-pass:end -->
