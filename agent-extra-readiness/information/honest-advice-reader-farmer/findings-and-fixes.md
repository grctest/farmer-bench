# Findings and fixes — honest-advice-reader lens

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored under `probes/`.

---

## F1 — Critical: published `value` + `error` reconstruct the concealed truth on every read

**File/symbol:** `src/farmbench/engine/info-network.ts#adviceObservation:290-317` — line 312 computes `error = round100(|value - truth|)` from the hidden `truth`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries:invoke:184-186` strips only `truth` (`const { truth: _hiddenTruth, ...publishedObservation } = observation;`) and line 250 publishes `observation: publishedObservation` including `value` and `error`.

**Live-caller chain:** `src/farmbench/tools/registry.ts:43,118` assembles `infoAdviceToolEntries` into `TOOL_REGISTRY` → `availableToolsForState` filters → `src/farmbench/runner/dispatcher.ts#invokeTool:803`, `#invokeToolInternal:828` → handler at `info-advice.ts:47-253` → `adviceObservation` at `:184`. This is the only production caller of `adviceObservation`.

**`--seed 1` probe:** `probes/probe-advice-leak.ts`, 24 dispatcher calls (8 sources × `price`/`yield`/`finance`), canonical truth read from live session state immediately before each call. Result: `trials: 24`, `candidateSetContainsTruth: 24`, `literalTruthKeyHits: 0`. Examples: `extension_bulletin`/price → value `350.48`, error `109.52`, truth `460 = value + error`; `crop_consultant`/price → value `481.97`, error `21.97`, truth `460 = value - error`; `herd_veterinarian`/finance → value `92868.19`, error `6181.81`, truth `99050 = value + error`.

**Impact:** `lat.md/information-programs.md#Advice and rumours:11` promises the published form omits hidden truth "so paid advice cannot reveal ground truth for free". The omission is cosmetic: the audit persona recovers the value in 24/24 reads with no canonical-state access. This is the lens being audited, so it is the top finding.

**Fix:** (1) In `info-advice.ts:185`, strip both derived fields: `const { truth: _hiddenTruth, error: _hiddenError, ...publishedObservation } = observation;` (keep `void _hiddenError`). (2) Prefer changing `adviceObservation` itself to return a publishable shape with only `sourceId, kind, value, accuracy, bias, conflictOfInterest`, computing `truth`/`error` internally for any engine caller; if an error band must be published, derive it from source `accuracy` alone (a fixed reliability bucket), never from the realized `value`/`truth` pair. (3) Update `tests/unit/tools/information-economy.test.ts:100-112` (which types `observation.error`) and add a seeded test asserting truth is not reconstructable from published fields.

---

## F2 — High: the truth-bearing type is public and redaction is a single-call-site convention

**File/symbol:** `src/farmbench/engine/info-network.ts#AdviceObservation:266-281` declares `readonly truth: number` as part of the returned interface; the type is re-exported by `src/farmbench/public/engine-misc.ts:71` and `src/farmbench/public/engine.ts:15`, and `adviceObservation` is listed in `src/farmbench/api-manifest.json:224`.

**Live-caller chain:** the only production caller is `info-advice.ts:184`, which happens to destructure `truth` away. `src/farmbench/index.ts` → `public/engine.ts` → `public/engine-misc.ts` → `info-network.ts` puts the raw function and type on the public surface. Any new caller — or an external consumer calling the public API — receives `truth` directly with no redaction.

**`--seed 1` probe:** `probes/probe-advice-leak.ts` observed `literalTruthKeyHits: 0` *only because* of the manual strip at line 185; the tool result's `observationKeys` are safe, but a direct `adviceObservation('neighbour_coffee', 460, 0.2)` from the public barrel returns `truth: 460` in plain text (verified by type/export trace and the function body at `:307-316`).

**Impact:** the "hidden" field is part of the advertised API contract, so withholding depends on every future caller remembering to strip it. This is a structural cause of F1, not a separate observed leak.

**Fix:** (1) Split into `InternalAdviceObservation` (truth/error, module-private) and `PublishedAdviceObservation` (no truth/error, exported) in `info-network.ts`; make `adviceObservation` return the published type and expose an internal `computeAdviceRead` for engine use. (2) Remove `AdviceObservation`'s truth-bearing shape from `public/engine-misc.ts:71` and `public/engine.ts:15`, then regenerate `src/farmbench/api-manifest.json` with `bun run api:manifest`.

---

## F3 — High: `adviceBiasScore` / `adviceConflictDiscount` / `adviceQualityMultiplier` have no production caller; conflict is advisory-only

**File/symbol:** `src/farmbench/engine/info-network.ts#adviceBiasScore:320-325`, `#adviceConflictDiscount:328-331`, `#adviceQualityMultiplier:339-347`.

**Live-caller chain:** `adviceBiasScore` is called only at `info-network.ts:341`, `adviceConflictDiscount` only at `:342`, both inside `adviceQualityMultiplier`, which itself has **no** caller in `src/` or `scripts/` (only `tests/unit/engine/precision-p2-fixes.test.ts:292`). `get_advice` builds `fidelityMultiplier` from `marketSensorMultiplier`/`weatherSensorMultiplier` and `adviceSubscriptionMultiplier` only (`info-advice.ts:151-165`) — none of the three helpers. All are re-exported publicly (`engine-misc.ts:82-84`).

**`--seed 1` probe / trace:** the free read publishes `conflictOfInterest: true` for `crop_consultant` and `equipment_dealer` (`probes/out-orientation.json` catalog), but because no quality multiplier is applied, those sources receive the same fidelity as a clean source under identical sensors/subscriptions. `lat.md/information-programs.md#Advice and rumours:11` names `adviceConflictDiscount` as the conflict discount — a published helper with no caller.

**Impact:** a conflict-of-interest disclosure is printed but has no mechanical effect on the noisy read, so an agent that "discounts conflicted advice" is not modeling the benchmark. Not a truth leak; an implemented-state/doc mismatch.

**Fix:** (1) Multiply `adviceQualityMultiplier(source.id)` into the `fidelityMultiplier` product at `info-advice.ts:162-165`, making `adviceBiasScore` and `adviceConflictDiscount` live. (2) Add a test that a conflicted source yields a weaker fidelity than an otherwise identical clean source. (3) If conflict is meant to be advisory only, delete the three helpers and remove their mention from `lat.md/information-programs.md#Advice and rumours`.

---

## F4 — High: `attend_event` knowledge flags never reduce risk; `adjustedRiskRate` / `knowledgeFlagReduction` are dead in production

**File/symbol:** `src/farmbench/engine/info-network.ts#knowledgeFlagReduction:485-491`, `#adjustedRiskRate:494-505`; `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries:23-89` writes `knowledgeFlags` at `:71-79`.

**Live-caller chain:** `knowledgeFlagReduction` is called only by `adjustedRiskRate:502`; `adjustedRiskRate` has no production caller (only `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:431-440` and public re-exports `engine-misc.ts:81,87`). In production `knowledgeFlags` is read only for de-duplication (`info-events.ts:50`) and display (`info-economy.ts:132`). The `attend_event` description at `info-events.ts:31-32` promises a flag "that reduces the relevant risk rate".

**`--seed 1` probe:** `probes/probe-orientation.ts` called `attend_event` with `grain_rescue_training` during a morning phase → `attendEventOk: true`, flags went `[] → ["grain_rescue_training"]`; no tool result or risk value changed. The advertised risk reduction is not observable through the public surface.

**Impact:** advisory-only seam; an agent paying for events gets no scoring/risk benefit. Out of scope to audit other info subsystems, but this is the advice-network's own flag contract.

**Fix:** (1) Call `adjustedRiskRate(baseRate, state.extendedSystems?.infoNetwork?.knowledgeFlags ?? [])` at the Night hazard rolls the flags name (e.g., `src/farmbench/engine/safety-system.ts#safetyIncidentRate` / `wellbeing-system.ts#ownerInjuryProbability` via the shared Night pass), so flags change realized risk. (2) Otherwise remove the "reduces the relevant risk rate" clause from the tool description and delete the dead helpers. (3) Add a regression test that attending an event changes the corresponding Night risk outcome over a fixed seed.

---

## F5 — Medium: orientation exposes rumours but not the advice sources or the enabling `get_advice` tool

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` (31-key view; no advice field), with rumours injected only by `src/farmbench/tools/registry/observe.ts:266`.

**Live-caller chain:** `get_observation` (`observe.ts:250-273`) → `buildObservation` → `seededBriefingRumours` (`info-network.ts:249-263`). The source catalog is reachable only via a separate `get_info_network` call (`observe.ts:1200-1214` → `info-economy.ts#informationNetworkSnapshot:127-165`).

**`--seed 1` probe:** `probes/out-orientation.json` — `observationMentionsGetAdvice: false`, `observationMentionsAdviceSources: false`, `rumourCount: 7`. `get_info_network` and `get_advice` are both registered/callable; native tool schemas advertise their names, which is why this is Medium rather than High.

**Impact:** a text-only agent relying on the observation does not learn that paid advice exists, which sources publish accuracy/bias, or that `get_info_network` is the catalog read — unlike other enabling affordances (`crewHint`, `pendingInputs`, `opportunities`) that the observation does surface.

**Fix:** add an `advice` view to `buildObservation` with source ids, published accuracy/bias bands, and a hint naming `get_advice`/`get_info_network`, or add a `get_advice` entry to `visibleProfitOpportunities` so the existing `opportunities` slice carries `tool`/`label`/`requires`.

---

## F6 — Medium: no regression guard against derived-field leaks; the existing test codifies the leaky shape

**File/symbol:** `tests/unit/tools/information-economy.test.ts:100-112` types the paid result's `observation` as `{ accuracy: number; error: number }` and asserts `data.observation.accuracy > 0`, but never asserts that truth is unrecoverable. `lat.md/information-programs.md#Advice and rumours:11` states the honesty guarantee in prose only; no automated check ties published fields to it.

**Live-caller chain:** this test reaches the same handler chain as F1 (`invokeTool → get_advice → adviceObservation`), so it is the natural place for a guard; it instead pins the leaky `error` field as part of the expected contract.

**`--seed 1` probe:** `probes/probe-advice-leak.ts` had to be written from scratch to detect the leak; the repository's own suite would pass unchanged with `error` published and `truth` stripped.

**Impact:** after any fix, nothing prevents reintroduction of a derived field that reconstructs truth.

**Fix:** (1) Change the test contract to the publishable shape and add a seeded loop over all 8 sources asserting that no published field equals or algebraically yields the engine truth. (2) Add a short lat.md note under `Advice and rumours` that derived fields (absolute error, confidence intervals) count as disclosure when they determine truth, so future docs do not treat field-name omission as sufficient.

---

## F7 — Low: fallback schema omits the `sourceId` alias the handler accepts

**File/symbol:** `src/farmbench/tools/input-schema-fallbacks.json` entry `get_advice: ["action", ..., "source", ..., "topic", ...]`; `src/farmbench/tools/registry/info-advice.ts:49` accepts `source`, `sourceId`, and `source_id` via `stringArgAny`.

**Live-caller chain:** `src/farmbench/tools/registry.ts:8-10,238-243` builds the provider-facing schema from `fallbackArgKeysFor('get_advice')`; a native caller that sends `sourceId` alone is rejected by `validateToolArgs` before the handler runs.

**`--seed 1` probe:** `probes/out-orientation.json` — `getAdviceSchemaHasSource: true`, `getAdviceSchemaHasTopic: true`, `getAdviceSchemaHasSourceId: false`; all successful probes therefore used `source`.

**Impact:** minor alias/validation mismatch with `lat.md/tool-domains.md#Argument normalization`; does not affect the intended `source` argument or the leak.

**Fix:** add `sourceId` and `source_id` to the `get_advice` key list in `input-schema-fallbacks.json` and regenerate `input-schema-fallbacks.ts` with the project's schema-migration script.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `get_advice` publishes `value` + `error`; truth = `value ± error` in 24/24 seed-1 reads |
| F2 | High | Truth-bearing `AdviceObservation` is public; redaction is a one-off strip at one call site |
| F3 | High | `adviceBiasScore`/`adviceConflictDiscount`/`adviceQualityMultiplier` have no production caller; conflict is advisory-only |
| F4 | High | `attend_event` flags never reduce risk; `adjustedRiskRate`/`knowledgeFlagReduction` dead in production |
| F5 | Medium | Observation surfaces rumours but not advice sources or the enabling `get_advice` tool |
| F6 | Medium | No regression guard; the existing test types `observation.error` as part of the contract |
| F7 | Low | `get_advice` fallback schema omits the `sourceId` alias the handler accepts |
