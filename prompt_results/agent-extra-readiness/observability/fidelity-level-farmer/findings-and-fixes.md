# Findings and fixes — fidelity levels change only the view?

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). All probes used `export PATH="/workspace/.tools:$PATH"` and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-10`; no live model was invoked, and no `src/` file was edited.

---

## F1 — Critical: fidelity labels are stamped into hashed canonical state, so identical runs get different identities

**File/symbol:** `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-119` writes `rulesetId`, `difficulty`, `observability` (lines 108-114), `perturbationProfile` and `profileIds` (line 116) into `FarmState.runConfig`. The comment at lines 93-98 claims it changes "no … other farm field." `src/farmbench/engine/facade.ts#stateHash` hashes the whole state, so the label changes `finalHash`.

**Live-caller chain:** `src/farmbench/cli/commands/run.ts` → `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:50-77` (provenance built at 60-70, applied at line 76) → `applyRunProvenanceToState` → `stateHash`. The CLI sweep `bun run farmbench run --seed 1 --observability <level>` goes through this path.

**`--seed 1` probe:** `fidelity-main.ts` §H `runDispatcherNoopYears('1',1,{observability:level})`: `steps=1460` and `navCents=19359296` at every level, but `finalHash=7d1a84cec8…` (full), `d2dd180ad5…` (noisy), `954bd333fb…` (delayed), `feb09cf595…` (missing). CLI repeated all four hashes. Contrast: the same seed with fidelity carried only by `createSession(..., {observability})` gave identical `stateHash=586620acd6…`, and `runScriptedFarmYears` (no provenance transform) gave identical `finalHash=b5ec822f7f…`/`profit=240167` at all four levels — proving the divergence is the stamping, not physics.

**Impact:** `lat.md/providers.md#Fidelity and perturbation` promises fidelity changes no state; `lat.md/catalog.md#Run configuration` says it changes no scoring semantics; `lat.md/provenance-integrity#Canonical hashing` requires stable identity. Cross-fidelity runs cannot share a comparability claim, and a manifest binding `stateHash` misrepresents identical physics as four distinct runs. This is the direct negation of the audit's headline lens.

**Fix:** (1) Remove `observability`, `perturbationProfile` and their derived `profileIds` from the hashed `FarmState.runConfig` seam (`run-config.ts#resolveRunConfig:220-247` and `run-provenance.ts:110-116`); keep them on `FarmRun` and the sealed manifest (`src/farmbench/persistence/run-manifest.ts#observabilityLevel`) as provenance. (2) Make `applyRunProvenanceToState` skip those labels entirely (leave `rulesetId`/`difficulty`, which genuinely change physics). (3) Add a metamorphic test asserting `stateHash` and 365-day `finalHash` are equal across `full|noisy|delayed|missing` after identical calls.

---

## F2 — High: `applyAgentObservability` delayed projection leaks future-dated records and current-day postings/events

**File/symbol:** `src/farmbench/runner/observability.ts#isCurrentDayRecord:427-442` returns true only when `day === context.currentDay`, so `day > currentDay` survives; `#withoutCurrentDay:407-425` inspects `record['day']` only, while `CURRENT_DAY_KEYS:263-269` names `postings` and `events` whose shapes (`src/farmbench/engine/observe.ts#DayPostingObservation:469-475`, `#DayEventObservation:477-481`) carry `tick`/`phase`, not `day`.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool:852` → `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:48-54` → `applyAgentObservability` for every read tool except `get_observation`. `applyAgentObservability` is live (one production caller), so this is an observable defect, not a dead helper.

**`--seed 1` probe:** `fidelity-main.ts` §E2, clock `day=1/yearIndex=0`: payload notices `[N-PAST(day=0), N-TODAY(day=1), N-FUTURE(day=4)]`, a current-day posting `{tick:raw.tick, phase:'morning'}` and event. Delayed projection returned `notice ids=N-FUTURE,N-PAST` with `futureNoticeKept=true` (only `N-TODAY` filtered), `currentPostingKept=true`, `currentEventKept=true`; full projection equalled input exactly.

**Impact:** the delayed level's own promise ("current-day postings and events are withheld"; the prompt's "never surface a record dated later than the simulated current day") is false on the read-tool path. A future-dated notice can be shown early; current-day ledger postings can be seen before the next day close.

**Fix:** (1) change `isCurrentDayRecord` to `day >= context.currentDay` with matching `yearIndex`; (2) in `withoutCurrentDay`, derive the day from `tick` via `src/farmbench/engine/clock.ts#clockAtTick` (or compare `tick >= dayStartTick`) so `postings`/`events` are actually withheld; (3) add tests that a future-dated notice and a current-day posting/event are absent from a delayed read payload.

---

## F3 — High: withheld/removed records leave declared counts stale (`noticeCount` delayed, `fieldCount` missing)

**File/symbol:** `src/farmbench/runner/observability.ts#applyObservability:198-222` filters `notices` in the delayed branch but never reassigns `noticeCount`; `:224-254` filters `fields` in the missing branch but never reassigns `fieldCount` (it does correctly rewrite `workOrderIds`/`workOrderCount`/`noticeCount` at lines 243-246). `src/farmbench/engine/observe.ts#Observation:565-838` declares `fieldCount`, `workOrderCount`, `noticeCount` as peer fields of the arrays.

**Live-caller chain:** `applyObservability` ← `src/farmbench/providers/prompt.ts#buildDayPrompt:216` and `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:65` (for `get_observation`) ← `src/farmbench/runner/dispatcher.ts#invokeTool:852`.

**`--seed 1` probe:** `fidelity-counts.ts`: a realistic 3-notice view (`N-PAST`, `N-TODAY`, `N-FUTURE`) at the seed-1 opening became `delayed notices=["N-PAST"] noticeCount=3 DESYNC=true`; the raw seed-1 view `fields 1→0` under missing while `fieldCount 1→1` (`fieldDesync=true`). `capacity` and `domains` also stayed unchanged after work orders were thinned.

**Impact:** the view contradicts itself — an agent sees "1 field" with zero fields, or "3 notices" with one — which can drive a planting/irrigation or notice-response decision against data that is not shown. This is exactly the prompt's "missing views desyncing counts" suspicion.

**Fix:** recompute `noticeCount = notices.length` in the delayed branch; add `fieldCount: fields.length` to the missing branch's returned object; derive `capacity.queued`/`paused` from the filtered `workOrders` or document them as canonical exempt channels; add invariant tests asserting every `*Count` equals its backing array length at every non-full level.

---

## F4 — High: `missing` is advertised by CLI/session but unrepresentable in `createRun`, and sealed as `full` in a season

**File/symbol:** `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS:22-27` and `#parseObservabilityLevel:50-57` accept four levels; `src/farmbench/engine/state/advanced-systems-state.ts#ObservabilityLevel:5` defines only `full|noisy|delayed`; `src/farmbench/engine/run-config.ts#resolveRunConfig:220-227` throws `unknown observability level` otherwise; `src/farmbench/runner/run-provenance.ts:110-114` skips writing `missing`; `src/farmbench/season/attempt.ts#buildAttemptProvenance:277-280` coerces `missing` to `undefined` and line 302 writes `observability: observability ?? 'full'`.

**Live-caller chain:** CLI `src/farmbench/cli/commands/run.ts` and `src/farmbench/season/cli.ts:434-439,575-578` advertise `missing`; `createSession(..., {observability})` applies it via `parseObservabilityLevel`; `buildAttemptProvenance` (`attempt.ts:609`) seals the published level.

**`--seed 1` probe:** `fidelity-main.ts` §A: `parseObservabilityLevel("missing")=missing`, `createRun(missing)=THREW unknown observability level: missing`; CLI `bun run farmbench run --seed 1 --observability missing` exited 0 with `observabilityLevel=missing` and `finalHash feb09cf595…`; session-level `missing` returned `get_observation ok=true`.

**Impact:** one of four advertised fidelities cannot be created through the canonical factory, cannot be stored in state, and is downgraded to `full` in season provenance. Fairness/prompt-parity checks that trust the sealed level cannot distinguish a `missing` run from a full-fidelity run, contradicting `lat.md/validity-evidence#Capabilities and disclosure`.

**Fix:** choose one source of truth: either add `missing` to `modes.json`, `advanced-systems-state.ts#ObservabilityLevel`, `FALLBACK_OBSERVABILITY` (`run-config.ts`), `invariants-advanced-systems.ts#OBSERVABILITY_LEVELS`, and remove the special cases at `run-provenance.ts:110-114`, `attempt.ts:277-280`, and scenario validation; or remove `missing` from `OBSERVABILITY_LEVELS`, CLI help, settings parsing and `applyObservability:224-254`. Add a test that CLI-advertised, `createRun`-accepted and season-sealed levels are the same set.

---

## F5 — Medium: `noisy` injects an advisory alert with no canonical basis

**File/symbol:** `src/farmbench/runner/observability.ts#ambiguousAlerts:150-165` appends `observability:ambiguous-alert` ("Conflicting records…") when `unitDraw(\`${baseKey}:ambiguity\`) < 0.5`; `applyObservability:187` calls it for `noisy`. The record has `kind:'event'`, `severity:'medium'`.

**Live-caller chain:** `applyObservability` ← `providers/prompt.ts#buildDayPrompt:216` and `dispatcher-transcript.ts:65` ← `dispatcher.ts#invokeTool:852`.

**`--seed 1` probe:** `fidelity-counts.ts` over ticks 0–11: injected at ticks 3, 5, 9 (`ticksInjected=3/12`), while the canonical seed-1 opening observation's only alert is `nutrient:status:F-001`. The alert is advisory (cannot trip `src/farmbench/runner/phase-controller.ts#criticalAlertIds` 3-strike locks) but can steer scouting/spend decisions.

**Impact:** the agent is told two records disagree when canonical state records no such disagreement — an advisory-only fabricated record, which the prompt explicitly treats as a finding rather than a pass.

**Fix:** add `source:'observability'` to the synthetic alert and exclude it from alert-count invariants, or move the message into `observability.notes` so no invented record enters the canonical alert list (`observation.alerts`).

---

## F6 — Medium: fidelity projects read-tool envelopes, not only the prompt view

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeTool:852` calls `observationWithSessionContext`; `src/farmbench/runner/dispatcher-transcript.ts:48-68` applies `applyAgentObservability`/`applyObservability` to `result.data`; lines 853-859 place the projected value into `ToolEnvelope.data` and line 867 caches it in `session.idempotency`.

**Live-caller chain:** as above; also the direct dispatcher path in `src/farmbench/runner/scripted.ts:819`.

**`--seed 1` probe:** `fidelity-main.ts` §B/§E2: noisy `get_observation` field0 `soilWaterMm 140 → 148.57`; synthetic read payload `soilWaterMm 25 → 25.43` with `observability` metadata added; canonical state and settlement stay identical (stage 7). Mutation codes were equal across levels.

**Impact:** an agent citing `get_observation().fields[0].soilWaterMm` as evidence, or a harness diffing tool-result envelopes, sees fidelity-derived numbers even though canonical state is identical. `lat.md/tools.md#Observations` describes these as compact agent views, which is defensible, but the distinction between "prompt view" and "canonical tool data" is erased at this boundary.

**Fix:** delete the projection from `invokeTool` (`dispatcher.ts:852`) and return `result.data` unchanged; keep `applyObservability` in `buildDayPrompt` only; if a projected read view is still wanted, expose it under an explicit `promptView` key that no settlement or evidence path consumes.

---

## F7 — Medium: no canonical/status tool and no full-level prompt disclosure; noisy's verification advice is not actionable

**File/symbol:** `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` exposes paginated field/zone/grid/NAV reads but no `get_canonical_observation` or `get_observability_status`; `src/farmbench/engine/observe.ts#ObservationOptions` (lines 841-856) has no `canonical` switch. `src/farmbench/providers/prompt.ts#buildDayPrompt:206-216` only surfaces `observability` metadata for non-full levels.

**Live-caller chain:** fidelity reaches the agent at `prompt.ts:216` and `dispatcher.ts:852`; the only disclosure is the `observability` object injected by `observability.ts:188-194,214-220,247-253,398-403`.

**`--seed 1` probe:** `fidelity-main.ts` §I: 427 tools, `fidelityTools=["get_observation"]`; `prompt level=full mentionsLevel=false`, `prompt level=noisy mentionsLevel=true`. The noisy note advises "confirm with a scouting visit before irreversible actions," but `scoutingObservation` is itself noisy (`lat.md/precision-agronomy#Scouting`).

**Impact:** an agent cannot verify which value is canonical before an irreversible action at `noisy`/`missing`, and cannot tell from the prompt that it is at `full`. The enabling-tool schema fallbacks are live (`registry.ts:238-342`), so the gap is specifically the missing canonical/status tools, not schema coverage.

**Fix:** add read-only `get_canonical_observation` (calling `buildObservation`, bypassing both projection boundaries) and `get_observability_status` (level + exact rules), visible via `providerVisibleTools` at every level; emit an explicit level disclosure in the `full` prompt too.

---

## F8 — Low: the published `observabilityReportKey` helper has no live production caller

**File/symbol:** `src/farmbench/runner/observability.ts#observabilityReportKey:258-260` (and its `ObservabilityConfig` type at lines 30-34). Grep of `src/` and `scripts/` finds only the definition; its sole reference is a test file. Compare the two projection helpers named in the prompt, which *are* live (`applyObservability` ← `prompt.ts:216`/`dispatcher-transcript.ts:65`; `applyAgentObservability` ← `dispatcher-transcript.ts:49`).

**`--seed 1` probe:** `observabilityReportKey({level:'noisy',seed:'1'}) = noisy:1`, but no production code calls it; there is no cross-fidelity grouping/report in the tool or CLI surface.

**Impact:** an exported helper that would naturally implement the fidelity metamorphic report is dead code; the published API suggests a comparison surface that does not exist.

**Fix:** wire it into the new seed-1 metamorphic report from stage 8 (group the four levels by `level:seed`, assert equal state/settlement and allow view differences), or delete it. Add an orphan check so exported runner helpers require a non-test caller.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | CLI path stamps fidelity into hashed `runConfig`; same seed/actions produce four different `finalHash` values |
| F2 | High | Delayed read projection keeps future-dated notices and current-day postings/events (`day ===` vs `>=`; `tick` not `day`) |
| F3 | High | Delayed `noticeCount` and missing `fieldCount` stay stale after records are withheld/removed |
| F4 | High | `missing` accepted by CLI/session but rejected by `createRun` and sealed as `full` in season provenance |
| F5 | Medium | `noisy` fabricates a `medium` conflicting-records alert with no canonical basis (ticks 3, 5, 9 at seed 1) |
| F6 | Medium | Read-tool `ToolEnvelope.data` carries fidelity-noised numbers and `observability` metadata, not only the prompt |
| F7 | Medium | No canonical/observability-status tool; `full` prompt omits level disclosure; noisy's verification advice unactionable |
| F8 | Low | `observabilityReportKey` has no live production caller |
