# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: the independent profile-parity verifier has no production implementation

- Where: `src/farmbench/validity/gates.ts#ValidityVerifiers.verifyProfileParity` (line 134) is consumed by `evaluateDisclosure` (lines 640–690); `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (lines 79–160) never supplies it, and no other module defines one (grep).
- Why it matters: the docs say verifiers recompute evidence independently, but the baseline-vs-renamed canonical comparison can only happen if an external caller passes both hashes *and* a verifier. In the release path V12 reports `profileParity=not supplied` and passes.
- Fix: implement `verifyProfileParity(baselineHash, perturbedHash)` in production verifiers (e.g. compare canonical hashes from a paired `--perturbation baseline|renamed` scripted probe at one seed and return equality), and pass `requireProfileParity: true` when the profile pair is expected.

## F2 — MEDIUM: the `renamed` profile renames only the `Available tools:` line

- Where: `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (lines 230–236) rewrites one regex-matched line; canonical tool names remain in the argument cheat-sheet, alert/enabling-tool hints and the rest of the prompt built by `src/farmbench/providers/prompt.ts#buildDayPrompt`.
- Why it matters: the model sees a mixed vocabulary, so the profile does not consistently test name-independence, and a model can simply call canonical names (translation leaves them unchanged).
- Fix: apply the rename to every tool-name occurrence in the prompt (e.g. run the rename over the assembled prompt except in prose that would become ambiguous), or document the profile as list-only.

## F3 — LOW: the units translation path is never enabled in production

- Where: `src/farmbench/providers/session.ts` line 1111 calls `translatePerturbedCall(call, options.perturbation)` with `unitsHint` defaulting false; `translateMetricAreas` then converts only `area_hectares`/`areaHectares` (perturbation.ts lines 150–174).
- Why it matters: the prompt tells the model to submit acres, but if it submits hectares under an `acres` key nothing converts and settlement uses a 2.47x area.
- Fix: pass `unitsHint` when the profile is `units`, or make the prompt/handler require an explicit `area_hectares` key, and reject ambiguous `acres` values outside a plausible band.

## F4 — LOW: `reordered` is semantically inert

- Where: `perturbation.ts#translatePerturbedCall` calls `reverseKeys` on args (lines 192–194) and `reorderSchemaProperties` reverses schema `properties` (lines 304–315).
- Why it matters: JS object key order does not affect reads, so the profile tests presentation only; that is fine, but it provides no round-trip evidence beyond display order.
- Fix: keep as a display-only profile and label it so; no state change needed.

## F5 — LOW: no committed baseline-vs-renamed hash diff

- Where: no lens/golden artifact targets perturbation (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- Fix: add a scripted `--seed 1` pair to the reference harness that records the terminal `stateHash` for every profile and asserts equality, then feed it to F1's verifier.

## Suspected seam verdict

The suspected seam (a translated call targeting the wrong tool or field) is **not confirmed in the translation code**: names are restored exactly and argument names are untouched. The real gap is that nothing independently verifies the round trip (F1), plus the partial rename (F2) and the dormant units path (F3).
