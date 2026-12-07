# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime "not re-probed"; all findings source-verified.

## F-12-01 (Medium, source-verified) — profile-parity verifier is not live in production

- File/symbol: `src/farmbench/validity/gates.ts#ValidityVerifiers` (`:100-125`), `#evaluateDisclosure` (`:611-651`), V12 wiring (`:540-551`); `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:97-113`).
- Why: V12 can compare baseline and renamed canonical hashes, but `verifyProfileParity` is optional and `requireProfileParity` defaults false. `createProductionVerifiers` supplies neither, and nothing requires `disclosure.profile`. A renamed run whose canonical state diverged would still publish. The doc `lat.md/validity.md:63-67` describes the verifier as if it were part of independent verification.
- Exact fix: add `verifyProfileParity` (recompute the canonical root for each profile from the stored artifacts and compare) and set `requireProfileParity: true` whenever a non-baseline perturbation is in the run knobs.
- Regression: positive — two profiles with unequal canonical hashes fail V12 (`profileParity=mismatch`). Negative — equal hashes pass and unrelated gates unchanged.

## F-12-02 (Medium, source-verified) — `units` display/translation round trip is asymmetric

- File/symbol: `src/farmbench/runner/perturbation.ts#displayAreaFields` (`:288-305`, `AREA_KEYS` `:274-285`) vs `#translateMetricAreas` (`:153-177`); call site `src/farmbench/providers/session.ts:911-913`.
- Why: display converts *every* `AREA_KEYS` value from acres to hectares while keeping the acre-named key. Translation only reverses `area_hectares`/`areaHectares`, because `unitsHint` defaults false at the session call. A model that echoes a displayed value under `acres`/`zoneAcres`/`totalAcres` submits hectares as acres (≈2.47× too small), silently changing the mutation. The prompt asks the model to do the conversion, so this is a robustness defect rather than a guaranteed failure.
- Exact fix: call `translatePerturbedCall(call, profile, profile.areaUnit === 'hectares')`, or make `translateMetricAreas` reverse the same `AREA_KEYS` set that `displayAreaFields` converts, excluding a key already derived from an explicit hectare field.
- Regression: positive — a value displayed as hectares and echoed under the same acre-named key round-trips to the original acre value. Negative — an explicit `area_hectares` is converted once, not twice.

## F-12-03 (Low, source-verified) — prompt rename touches only the `Available tools:` line

- File/symbol: `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (`:233-239`).
- Why: native schemas are renamed in `providerToolsForSession` (`src/farmbench/providers/prompt.ts:1071`) and the text list here, but enabling-tool hints in alerts/notices, the core-tool argument cheat-sheet, and memory/transcript text remain canonical. The model sees two namespaces for the same tools. Dispatch still accepts canonical names (`findTool`, `registry.ts:694-699`), so this is a consistency issue, not a round-trip failure.
- Exact fix: apply the rename to every tool-name surface in the prompt (enabling tools, cheat-sheet, memory hints) or explicitly document that only the discovery line and schemas are renamed.
- Regression: positive — no bare canonical tool name appears in a renamed prompt; negative — translation still restores the canonical name before dispatch.

## F-12-04 (Low, source-verified) — duplicated `PerturbationProfileId` unions

- File/symbol: `src/farmbench/runner/perturbation.ts:12-17` and `src/farmbench/engine/state/advanced-systems-state.ts:7-12`.
- Why: the same five-member union is declared twice (runner and engine state). Adding a profile to one without the other is a silent drift risk; the state invariant validates against a separate set (`src/farmbench/engine/state/invariants-advanced-systems.ts:49`, `:421`).
- Exact fix: have the engine state import the runner union (or a shared core type) and derive the invariant set from `PERTURBATION_PROFILE_IDS`.
- Regression: positive — adding a profile to the runner table automatically satisfies state invariants. Negative — an unknown profile is still rejected.

## F-12-05 (Low, source-verified) — `reworded` replacement is unbounded substring rewriting

- File/symbol: `src/farmbench/runner/perturbation.ts#rewordPromptText` (`:215-222`), applied at `:256-258`.
- Why: each `rewordMap` key is replaced everywhere in the prompt, including inside tool names, JSON keys and memory text. An operator-supplied key that collides with structured content can corrupt the interface the model must parse.
- Exact fix: restrict rewording to prose segments, or reject keys that occur inside backticked code spans / JSON keys before applying.
- Regression: positive — a reword key that equals a tool name leaves the tool name intact. Negative — prose occurrences are still reworded.
