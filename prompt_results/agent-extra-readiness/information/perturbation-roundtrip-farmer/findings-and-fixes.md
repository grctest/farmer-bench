# Findings and fixes

Severity-ranked. All findings are **source-verified** in the current checkout. No tests or runtime probes were executed (operator constraint); the fixed-seed dispatcher/CLI probe was skipped and runtime behavior was not re-probed — conclusions rely on static file/symbol evidence and live-caller chains.

| Id | Severity | Title |
|---|---|---|
| F1 | HIGH | Production profile-parity verifier missing; V12 passes `profileParity=not supplied` |
| F2 | MEDIUM | `renamed` rewrites only the `Available tools:` line; text cheat-sheet/native schemas disagree |
| F3 | MEDIUM | Documented "field labels" rewrite is absent — the label half of the lens is untestable |
| F4 | MEDIUM | Only committed parity test is vacuous for mutations (baseline gets `UNKNOWN_TOOL`) |
| F5 | LOW | `unitsHint` never enabled; hectare-conversion path dormant |
| F6 | LOW | `rewordMap` published with no live caller; `reworded` is hint-only |
| F7 | LOW | `reordered` is presentation-only (no state semantics) |
| F8 | LOW | No committed `--seed 1` baseline-vs-renamed hash artifact; default CLI probe cannot exercise translation |

---

## F1 — HIGH: production profile-parity verifier missing; V12 passes vacuously

- **Where:** `src/farmbench/validity/gates.ts#ValidityVerifiers.verifyProfileParity` (lines 138–141) and `#requireProfileParity` (line 161); consumer `src/farmbench/validity/gates.ts#evaluateDisclosure` (lines 670–710), reached from `#evaluateValidityGates` V12 wiring (lines 590–601); producer `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (lines 137–155) omits both.
- **Live caller chain:** `scripts/release.ts`/`scripts/validity-gates.ts` → `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` → `gates.ts#evaluateValidityGates:478` → `gates.ts#evaluateDisclosure:595` → `verifyProfileParity` = `undefined`. Repo-wide grep finds no other definition and no caller setting `requireProfileParity`.
- **Observed result (static):** `evaluateDisclosure` line 691 sets `profilePass = !requireProfileParity` = `true`; line 692 sets `profileDetail = 'not supplied'`; lines 693–705 consult the verifier only when `disclosure.profile` is present, which the release path does not supply. V12 passes as `profileParity=not supplied`.
- **Why it matters:** this is the exact guarantee the lens asks for — an independent recomputation that fails closed on a canonical mismatch between profiles. Today a baseline-vs-renamed divergence would not block publication. It contradicts `lat.md/validity.md#Independent verifiers` (line 69) and `lat.md/design-decisions.md` (line 63).
- **Fix:** add `verifyProfileParity` to the `verifiers` object returned by `createProductionVerifiers`, comparing independently sourced hashes (`baselineHash === perturbedHash`, both non-empty) from `ProductionVerifierInput.profileHashes`; return null/false when absent. Set `requireProfileParity: true` on the release path when a profile pair is used; forward it through `publish-gate.ts#evaluatePublicationGate` and check it in `production-verifiers.ts#productionVerifiersSatisfied`.

## F2 — MEDIUM: `renamed` renames only the `Available tools:` line

- **Where:** `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` (lines 230–236) regex-replaces only `^Available tools: (.*)\.$`; `src/farmbench/providers/prompt.ts#renderCoreToolSignatures` (line 982) emits canonical `${name}(...)`; `src/farmbench/providers/prompt.ts#providerToolsForSession` (line 1083) renames native schemas via `perturbedToolName`.
- **Live caller chain:** `session.ts#runProviderDay` → `prompt.ts#buildDayPrompt` (`render()` at line 673) → `applyPromptPerturbation`; native path `providerToolsForSession:1070` → adapter tool list.
- **Observed result (static):** under `renamed` a text-only model sees `plant_field_v2` in `Available tools:` but `plant_field(...)` in `Core tool args:`; native tool schemas carry `plant_field_v2`. Enabling-tool hints and template prose stay canonical.
- **Why it matters:** the profile does not consistently test name-independence; a model can simply use canonical names from the cheat-sheet. It does **not** cause state divergence (both forms translate to the same canonical tool), so this is a test-fidelity gap, not a mutation defect.
- **Fix:** apply `perturbedToolName` to every tool-name occurrence in the assembled text prompt, or document `renamed` explicitly as an `Available tools:`-line-only profile in `lat.md/runner-internals.md#Replay timelines and perturbation`.

## F3 — MEDIUM: documented "field labels" rewrite is absent

- **Where:** `lat.md/providers.md#Fidelity and perturbation` (lines 59–61) claims the profile "rewrites names and field labels while translating calls back"; the prompt §1 repeats it. In `src/farmbench/runner/perturbation.ts`, `#perturbedToolList` (135–140) and `#perturbedToolName` (108–116) suffix only tool names, `#applyPromptPerturbation` (222–257) edits one prompt line plus hint lines, and `#translatePerturbedCall` (180–201) restores only tool name + units + key order. No argument field name is ever rewritten.
- **Live caller chain:** `prompt.ts:673` → `applyPromptPerturbation`; `session.ts:1118` → `translatePerturbedCall` → `invokeBatch(session.ts:1191)`.
- **Observed result (static):** for every shipped profile, `translatePerturbedCall` copies argument keys verbatim; there is no field-name inverse to exercise. The "label" half of the renamed-tool/label lens is therefore unverified.
- **Why it matters:** a future field-name mistranslation could not be detected by any current profile, because none produce renamed labels.
- **Fix:** either add a deterministic reversible field-label map used at prompt/schema projection and inverted in `translatePerturbedCall` (e.g. `canonicalFieldName`), or correct `lat.md/providers.md` to say only tool names, units and display order are perturbed.

## F4 — MEDIUM: the only committed parity test is vacuous for mutations

- **Where:** `tests/unit/providers/provider-observability.test.ts#renamed tool aliases translate back without changing state parity` (lines 43–73). The fixed response at lines 49–50 is `get_observation_v2` for both sessions; baseline is created without `perturbation` (default `baseline`, lines 52–56), renamed with `'renamed'` (lines 57–65).
- **Live caller chain:** test → `src/farmbench/providers/session.ts#runProviderDay` → `translatePerturbedCall` (`session.ts:1118`) → `invokeBatch` (`session.ts:1191`) → `src/farmbench/runner/dispatcher.ts#invokeToolCore:1084` → `findTool:1146` → `UNKNOWN_TOOL` branch (1149–1176).
- **Observed result (static):** baseline's `canonicalToolName('get_observation_v2','baseline')` leaves the name unchanged (no suffix configured), so `findTool` misses and the call is rejected; renamed strips to canonical `get_observation`, a read-only call. Both leave state unchanged, so the `stateHash` equality at lines 70–72 passes without any mutation. The test asserts no outcome-code equality and no mutating tool.
- **Why it matters:** the benchmark's only committed round-trip parity assertion cannot detect the failure mode this lens targets — a translated mutation that lands differently across profiles.
- **Fix:** send the correctly-perturbed call to each profile (baseline `get_observation`, renamed `get_observation_v2`), add at least one mutating tool with identical canonical args (e.g. `end_phase` or a cash/work-order tool), and assert equal outcome codes plus equal `stateHash`.

## F5 — LOW: `unitsHint` never enabled; hectare-conversion path dormant

- **Where:** `src/farmbench/providers/session.ts:1118` and `src/farmbench/runner/play.ts:225` call `translatePerturbedCall(call, perturbation)` with `unitsHint` defaulting to `false` (`perturbation.ts:183`); `#translateMetricAreas` (150–174) converts only explicit `area_hectares`/`areaHectares`, while the `AREA_KEYS` loop is gated on `unitsHint`; `src/farmbench/providers/prompt.ts:627` shows hectares via `displayAreaFields` and tells the model to submit acres.
- **Live caller chain:** `runProviderDay` → `translatePerturbedCall:1118` → `invokeBatch:1191` → tool handler settlement.
- **Observed result (static):** if a model emits a hectare number under an existing `acres` key, no conversion occurs and settlement prices a ~2.47× area.
- **Fix:** pass `unitsHint = (perturbation === 'units')` at both call sites, or require an explicit `area_hectares` key and reject out-of-band `acres` values.

## F6 — LOW: `rewordMap` published with no live caller

- **Where:** `src/farmbench/runner/perturbation.ts#rewordPromptText` (212–219), reachable only via `#applyPromptPerturbation(..., rewordMap)` (253–255); `src/farmbench/providers/prompt.ts#BuildDayPromptOptions.rewordMap` (line 125) forwarded at line 676. Repo-wide grep finds no caller that supplies it.
- **Live caller chain (to the dead branch):** `runProviderDay` → `buildDayPrompt:673` → `applyPromptPerturbation:676` → `rewordPromptText:254` — unreachable because `options.rewordMap` is always undefined.
- **Observed result (static):** `reworded` only adds the "wording may differ" hint (lines 238–242); the instruction is never paraphrased.
- **Fix:** supply a deterministic `rewordMap` from run config, or remove the option/branch and document `reworded` as hint-only.

## F7 — LOW: `reordered` is presentation-only

- **Where:** `src/farmbench/runner/perturbation.ts#translatePerturbedCall` calls `#reverseKeys` (192–194); `#reorderSchemaProperties` (305–315) reverses displayed properties; `prompt.ts#renderCoreToolSignatures` uses `perturbedParameterOrder` (977–981).
- **Live caller chain:** `session.ts:1118` → `invokeBatch:1191`; `prompt.ts:1085` → adapter schemas.
- **Observed result (static):** JS object key order does not affect handler reads, so no state semantics are exercised; the profile tests display order only.
- **Fix:** keep as a display-only profile and label it as such in `lat.md/runner-internals.md#Session snapshots and perturbation`; no state change needed.

## F8 — LOW: no committed `--seed 1` hash artifact; default CLI probe cannot exercise translation

- **Where:** grep of `scripts/` finds no baseline-vs-renamed perturbation probe; `lat.md/validity-evidence.md` has no perturbation lens/golden. The prompt's literal probe uses default driver `noop_loop` (`src/farmbench/cli/commands/run.ts:197–202`), which issues only canonical `end_phase`/`end_day` with empty args (`src/farmbench/runner/dispatcher-scripted.ts:88–98`), so `translatePerturbedCall` is never called.
- **Live caller chain:** `cli.ts run --perturbation renamed` → `run.ts:264–271,318–328` → `runDispatcherNoopYears:40–110` → `invokeTool` on clock tools only.
- **Observed result (static):** equal terminal hashes would be trivially explained by non-enumerable provenance (`run-provenance.ts:130–153`), not by a verified call round trip.
- **Fix:** add a deterministic scripted probe at seed 1 that runs one identical call script — including a mutation — under both profiles, records `snapshot(run).stateHash` and canonical call hashes to a committed JSON artifact, and wires it to `disclosure.profile` for F1's verifier.

---

## Suspected seam verdict

The suspected seam — a translated call targeting the wrong tool or field and silently changing the compared run — is **not present** in current source: names are restored exactly, argument keys are copied verbatim, the dispatcher resolves the canonical name via `findTool`, and no canonical tool ends in `_v2`. The real failures are the missing independent verifier (F1), the partial/unimplemented perturbation surfaces (F2, F3), a vacuous parity test (F4), and the absence of any committed cross-profile evidence (F8).

## Resolved since prior audit

Prior report in this folder (historical lead only) listed F1–F5. Re-checked against current source:

- **None of the prior findings are resolved.** All remain open.
- F1 (prior: verifier unimplemented) — **still open**; `createProductionVerifiers` still omits `verifyProfileParity`; `evaluateDisclosure` still defaults `profilePass = !requireProfileParity`.
- F2 (prior: list-only rename) — **still open**; cheat-sheet at `prompt.ts:982` still canonical.
- F3 (prior: units hint dormant) — **still open**; call site moved from line 1111 to line 1118 but behavior unchanged; `translateMetricAreas` is a module-local function (not exported), so the historical "`translateMetricAreas` exported symbol" wording is corrected here.
- F4 (prior: `reordered` inert) — **still open**.
- F5 (prior: no committed hash diff) — **still open**; `scripts/` still has no profile probe.
- Line numbers shifted slightly (`session.ts` 1111 → 1118). All findings above were re-derived from current source rather than carried over.

**New findings not in the prior audit:** F3 (documented field-label rewrite absent), F4 (committed parity test is vacuous for mutations), and the observation that the prompt's default-driver CLI probe cannot exercise translation (folded into F8).
