# Findings and fixes — observability fidelity is view-only?

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). All probes used `export PATH="/workspace/.tools:$PATH"` and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-10`; no live model was invoked.

---

## F1 — Critical: fidelity labels are written into canonical state, changing the run hash

**File/symbol:** `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-119` writes `rulesetId`, `difficulty`, `observability` (lines 110-115), `perturbationProfile` and `profileIds` (line 116) into `FarmState.runConfig`. Its own comment at lines 93-98 claims it changes "no … other farm field". `src/farmbench/engine/run-config.ts#resolveRunConfig:210-248` likewise stores `observability`, `noisePct`, `delayHours`, `missingRecordPct` and `ambiguousAlertPct` on `RunConfigState`. `src/farmbench/engine/facade.ts#stateHash:328` hashes the whole state including that seam.

**Live-caller chain:** `src/farmbench/cli/commands/run.ts:158-166` → `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:50-77` (provenance built at 60-70, applied at 76) → `applyRunProvenanceToState` → `stateHash`. The scripted path is the same: `run.ts:188-211` → `src/farmbench/runner/scripted.ts#runScriptedFarmYears:84-109` (`transformState` passed by the CLI) → `applyRunProvenanceToState`. A second chain bypasses provenance helpers entirely: `createRun({observability})` → `facade.ts:105-141` → `resolveRunConfig` → `applyRunConfigToState:283-338`.

**`--seed 1` probe:** `bun /tmp/opencode/observability-probe.ts` §2 stamped one clean state with each level → four distinct state hashes `5ad865bd…` (full), `214f0de9…` (noisy), `6edbe75c…` (delayed), `2fb30150…` (missing). §3 `runDispatcherNoopYears('1',1,{observability:level})`: 1460 steps and `navCents 21175513` at every level, but terminal hashes `8ef4a986…` / `882805c75…` / `16a79148…` / `125b56a9…`. CLI confirmation: `bun run farmbench run --seed 1 --observability full|noisy` → profileIds `observability:full` / `observability:noisy`; scripted CLI → `finalHash 25011b20…` vs `889fc670…` with identical `navCents 18909070` and `profitCents -7676930`.

**Impact:** `lat.md/providers.md#Fidelity and perturbation:27` and `lat.md/catalog.md#Run configuration:17` promise fidelity changes no rules/scoring; `lat.md/design-decisions#Hash order` and `lat.md/provenance-integrity#Canonical hashing` require stable identity. Cross-fidelity runs cannot share a comparability claim, and a manifest that binds `stateHash` misrepresents identical physics as different runs. This is the direct negation of the audit's headline lens.

**Fix:** (1) Remove `observability`, `perturbationProfile` and their derived `profileIds` from the hashed `FarmState.runConfig` seam; keep them as fields on `FarmRun` and on the sealed manifest (`src/farmbench/persistence/run-manifest.ts:24-25,66-67`) where they are provenance, not physics. (2) Simplify `applyRunProvenanceToState` to a no-op for those labels (or delete it and its three call sites in `dispatcher-scripted.ts:76`, `scripted.ts` CLI transform, `lifecycle-drivers.ts:783`), leaving `rulesetId`/`difficulty` hashing intact because those genuinely change physics. (3) Add a metamorphic test asserting `stateHash(createRun({seed:'1'}))` and `finalHash` are equal across `full|noisy|delayed|missing` after identical calls.

---

## F2 — High: fidelity projects read-tool payloads, not only the prompt view

**File/symbol:** `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:41-69` — line 47 returns data unchanged only for non-read-only tools; lines 48-54 call `applyAgentObservability` for every other read tool and lines 65-68 call `applyObservability` for `get_observation`. `src/farmbench/runner/observability.ts#applyAgentObservability:322-405` mutates numbers listed in `NOISY_NUMERIC_KEYS:297-304`, filters arrays in `MISSING_RECORD_KEYS:271-295`, and injects `observability` metadata at lines 398-403.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool:803,851-868` → line 852 `observationWithSessionContext` → `applyObservability`/`applyAgentObservability` → line 853 `boundToolResultData` → lines 854-859 `ToolEnvelope.data` → line 867 idempotency cache. The direct path repeats it at `src/farmbench/runner/scripted.ts:819`.

**`--seed 1` probe:** probe §5 `invokeTool(session,'get_observation',{})` returned `soilWaterMm 140 / healthPct 100 / observability undefined` at `full`, but `soilWaterMm 148.57 / healthPct 97.2 / observability:{level:"noisy",…}` at `noisy`, and no `field0` at `missing`. Purity probe: a synthetic read payload went `soilWaterMm 25 → 25.43` at `noisy`; a 20-record `missing` projection dropped `fields 20→17` and `records 20→18`. Mutation calls stayed identical (probe §6: `end_phase` codes/data and `stateHash e2187602…` equal at full/noisy/missing).

**Impact:** the audit lens requires tool payloads to carry identical values at every fidelity level. An agent that cites `get_observation().fields[0].soilWaterMm` as evidence, or a harness diffing tool result envelopes, sees fidelity-derived values even though canonical state is identical. `lat.md/tools.md#Observations` describes these as "compact agent views", but the projection is applied to the envelope rather than only to the rendered prompt.

**Fix:** (1) Delete the projection from `invokeTool` at `dispatcher.ts:852` and return `result.data` unchanged. (2) In `prompt.ts#buildDayPrompt:216-233`, keep `applyObservability` for the prompt body only (it is already confined to `render()` at lines 263-295), and expose the active level via a dedicated read tool instead of payload metadata. (3) If a projected read view is still wanted, return it under an explicit `promptView` key that no settlement or evidence path consumes, and keep `ToolEnvelope.data` canonical.

---

## F3 — High: the advertised `missing` level is not representable in run config

**File/symbol:** `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS:22-27` and `parseObservabilityLevel:50-57` accept four levels; CLI help at `src/farmbench/cli/commands/run.ts:39-42` and `src/farmbench/season/cli.ts:434-439` advertises `missing`, and `src/farmbench/settings.ts#parseConfiguredObservability:177-185` accepts it. But `src/farmbench/engine/state/advanced-systems-state.ts#ObservabilityLevel:5` defines only `full|noisy|delayed`, `src/farmbench/catalog/data/run-modes/modes.json:32-60` lists only those three, `src/farmbench/engine/run-config.ts#resolveRunConfig:210-218` throws `unknown observability level` otherwise, and `src/farmbench/engine/state/invariants-advanced-systems.ts#OBSERVABILITY_LEVELS:43-47,406-407` rejects it.

**Live-caller chain:** CLI `run.ts:107-109` (casts to the four-level union) → `resolvedObservability` at 158 → `runDispatcherNoopYears` options at 215-220 → provenance only (`dispatcher-scripted.ts:60-77`); `run-provenance.ts#applyRunProvenanceToState:110-114` explicitly skips writing `missing` into the state seam. Scenario validation independently rejects it at `src/farmbench/runner/scenario-library.ts:483-486`.

**`--seed 1` probe:** probe §1 `createRun({seed:'1', observability:'missing'})` → `THREW: unknown observability level: missing`. CLI `bun run farmbench run --seed 1 --observability missing` exits 0 and prints `observabilityLevel:"missing"` in the result with `profileIds ["difficulty:standard","observability:missing","perturbation:baseline"]`, while probe §2 shows the state seam stays `observability: undefined`. The session still applies the `missing` prompt transform via `createSession` → `parseObservabilityLevel`, so the run uses one level and records another.

**Impact:** one of four advertised fidelities cannot be created through `createRun`, cannot appear in a scenario, and is recorded inconsistently by the public CLI. A fairness or comparability check that trusts the state seam sees "no level"; one that trusts the result sees "missing".

**Fix:** choose one source of truth. Either add `missing` to `modes.json`, `advanced-systems-state.ts#ObservabilityLevel`, `FALLBACK_OBSERVABILITY:152-182` and `invariants-advanced-systems.ts#OBSERVABILITY_LEVELS`, then remove the special cases in `run-provenance.ts:110-114` and `scenario-library.ts:483-486`; or remove `missing` from `OBSERVABILITY_LEVELS`, CLI help, `settings.ts` parsing and `applyObservability:224-254`, and make `parseObservabilityLevel` fail on it before the prompt boundary. Add a test that CLI-advertised levels and `createRun`-accepted levels are the same set.

---

## F4 — Medium: `noisy` fabricates an alert; `delayed`/`missing` withhold records, and the recovery advice is only partly actionable

**File/symbol:** `src/farmbench/runner/observability.ts#ambiguousAlerts:150-165` appends `observability:ambiguous-alert` ("Conflicting records…") when `unitDraw(...) < 0.5`; `applyObservability:187` calls it. `delayed` filters notices/alerts at lines 200-213; `missing` drops records via `withoutRecord:139-147` and tells the agent to "use history tools to recover retained records" at line 251, while `MISSING_RECORD_KEYS:271-295` also applies to generic read projections.

**Live-caller chain:** `applyObservability` ← `src/farmbench/providers/prompt.ts:216` and `dispatcher-transcript.ts:65`; `applyAgentObservability` ← `dispatcher-transcript.ts:49` for every read tool.

**`--seed 1` probe:** purity probe found `observability:ambiguous-alert` injected at `tick=3` alongside a canonical alert, although probe §8 showed the seed-1 opening observation has `alerts: []`. `applyObservability(missing)` dropped field 0 (`fields 1→0`). A 20-record `applyAgentObservability(missing)` payload dropped `fields 20→17`, `records 20→18` but kept `fieldHistory 20→20`; the `observability` metadata was added to every projected payload.

**Impact:** the agent is told two records disagree when canonical state has none; a `medium` alert is advisory (it cannot trigger `phase-controller.ts#criticalAlertIds` 3-strike locks), but it can steer scouting/spend decisions. Under `missing`, some history reads are still projected, so the note's recovery promise is only partially true.

**Fix:** (1) Add `source:'observability'` to the synthetic alert and keep it out of any alert-count invariant. (2) Replace the note at line 251 with the exact tools that bypass the level (or the `canonical:true` argument from F5). (3) Exclude read tools used for recovery from `applyAgentObservability`, or make `MISSING_RECORD_KEYS` opt-in per tool.

---

## F5 — Medium: no tool returns canonical, unprojected truth for a suspicious reading

**File/symbol:** `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:1238-1249` exposes paginated field/zone/grid/NAV reads but nothing about the active fidelity or an unprojected view. `src/farmbench/engine/observe.ts#buildObservation:667` is fidelity-free, and `ObservationOptions:615-628` has no `canonical` switch.

**Live-caller chain:** fidelity reaches the agent at `prompt.ts:216-233` and `dispatcher.ts:852`; the only disclosure is the `observability` metadata object added by `observability.ts:188-194,214-220,247-253,398-403`.

**`--seed 1` probe:** probe §9 counted 403 registered tools; `fidelityRelatedTools` was `["get_observation"]` (the name filter matches no dedicated canonical/level tool). The prompt does contain the level and fidelity notes (`promptMentionsObservability=true`, `promptMentionsLevel=noisy=true`), so the agent knows *that* readings are noisy but cannot verify *which* value is canonical before an irreversible action. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:374` / `#toolArgSchema:553` are live via `registry.ts:238-243,297-298,338-342`, so enabling tools are schema-visible; the gap is the missing canonical read, not schema fallbacks.

**Impact:** the noisy level's own advice ("confirm with a scouting visit before irreversible actions") cannot be completed through a tool that returns the unprojected field/herd value; `scoutingObservation` in `lat.md/precision-agronomy#Scouting` is itself a noisy report.

**Fix:** add a read-only `get_canonical_observation` tool (or `canonical: true` on `get_observation`) that calls `buildObservation` and returns its raw fields/herds/alerts, bypassing both projection boundaries, and add a `get_observability_status` tool returning the active level and the exact projection rules. Gate both behind `providerVisibleTools` so they are available to the agent at every level.

---

## F6 — Medium: season provenance seals a `missing` run as `full`

**File/symbol:** `src/farmbench/season/attempt.ts#buildAttemptProvenance:267-328` — lines 277-280 coerce `dayOptions.observability === 'missing'` to `undefined`, line 302 writes `observability: observability ?? 'full'` into `modelSettings`, and line 314 omits the top-level `observability` field. Caller: `buildAttemptProvenance` at `attempt.ts:609`.

**Live-caller chain:** `season/cli.ts:575-578` (parses `--observability`) → `src/farmbench/season/orchestration.ts#orchestrateSeason` → `executeAttempt` (`attempt.ts:331`) → `buildAttemptProvenance:609` → `src/farmbench/runner/results.ts#buildResultProvenance` → sealed attempt manifest (`season/manifests.ts#attemptContentHash`). `src/farmbench/validity/gates.ts#evaluateFairness:268` later compares `model.observability` from fairness evidence (`disclosure.ts#FairnessSettingsInput:106-119`).

**Evidence:** code chain plus probe §1/§2: the CLI accepts `missing` as a label while `createRun` rejects it and the state seam stays undefined, so the only remaining record of the level is this provenance path — which mislabels it as `full`.

**Impact:** a season that actually applied the `missing` prompt transform is published as a full-fidelity model. Any fairness, prompt-parity or cross-fidelity comparison that trusts the sealed provenance cannot distinguish the two, contradicting `lat.md/validity-evidence#Capabilities and disclosure` and `lat.md/validity#Publication gates`.

**Fix:** pass the actual level through: replace lines 277-280 with `const observability = input.dayOptions.observability ?? 'full';`, use it at lines 302 and 314, and validate it against the single level union from F3. Regenerate any affected sealed manifests and add a test that a `missing` attempt's `modelSettings.observability` equals `missing`.

---

## F7 — Low: published fidelity/perturbation helpers have no live production caller

**File/symbol:** `src/farmbench/runner/observability.ts#observabilityReportKey:258-260` (and its `ObservabilityConfig` type at 30-34) is referenced only by `tests/unit/runner/agent-surface.test.ts:209,413`. `src/farmbench/runner/perturbation.ts#perturbedToolList:136-141` is referenced only by the same test file (lines 228, 416); `#perturbedParameterOrder:192-199` has no caller in `src/` or `tests/`.

**Live-caller chain:** none in production. By contrast the helpers the docs do name are live: `applyObservability` ← `prompt.ts:216`/`dispatcher-transcript.ts:65`, `applyPromptPerturbation` ← `prompt.ts:295`, `translatePerturbedCall` ← `providers/session.ts:806`, `perturbationProfile`/`PERTURBATION_PROFILES` ← `perturbation.ts:81`/`prompt.ts`. `lat.md/runner-internals#Session snapshots and perturbation` names the live ones only.

**Impact:** three exported helpers suggest a fidelity comparison/reporting surface that does not exist; `observabilityReportKey` in particular would be the natural implementation of the cross-fidelity grouping needed by F1/F6, but no caller uses it.

**Fix:** wire `observabilityReportKey` into the new fidelity metamorphic report from stage 8 (group the four seed-1 runs by `level:seed`), wire `perturbedToolList` into `prompt.ts#providerToolsForSession` so the renamed profile is exercised end-to-end, and either use `perturbedParameterOrder` in schema projection or delete it. Add an orphan check so exported runner helpers require a non-test caller.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Fidelity labels stamped into canonical state; identical seed/actions produce different `stateHash`/`finalHash` per level |
| F2 | High | Read-tool payloads carry fidelity noised values and `observability` metadata, not just the prompt view |
| F3 | High | `missing` advertised by CLI/settings but rejected by `createRun`, catalog and invariant; state seam left undefined |
| F4 | Medium | `noisy` fabricates a conflicting-records alert; `missing` recovery note only partly actionable through projected read tools |
| F5 | Medium | No tool returns canonical unprojected truth; agent cannot verify a suspected noisy reading before acting |
| F6 | Medium | Season provenance seals a `missing`-fidelity attempt as `observability:'full'` |
| F7 | Low | `observabilityReportKey`, `perturbedToolList`, `perturbedParameterOrder` have no live production caller |
