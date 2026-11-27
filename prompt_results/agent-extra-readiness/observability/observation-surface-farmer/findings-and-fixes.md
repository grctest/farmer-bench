# Findings and fixes — observation surface

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); probe scripts are in `/tmp/opencode/probe-observability-01/`.

---

## F1 — Critical: the herd-care readiness slice is empty while the seed-1 herd starves to zero

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:813-857` — the herd-care filter admits a herd when `feedReserveKg<=0` or `waterReserveL<=0` (lines 817-819), but `due` is copied only from `careStatus(herd,clock).reasons` (line 836). `src/farmbench/engine/care.ts#careStatus:213-245` emits `feed`, `water`, `feed_reserve_empty`, `water_reserve_empty` only when `herd.care !== undefined` (lines 221-245).

**Live-caller chain:** `buildObservation` → `src/farmbench/tools/registry/observe.ts#observeToolEntries:260` (`get_observation`) → `src/farmbench/runner/dispatcher.ts#invokeToolInternal:852-853` → text prompt via `src/farmbench/providers/prompt.ts#buildDayPrompt:216-233`. Same builder feeds `src/farmbench/runner/play.ts:67` and `src/farmbench/runner/delegation.ts:126`.

**`--seed 1` probe:** probe6 — `H-001` has `feedReserveKg:0`, `waterReserveL:0`, `careStatus().reasons:[]`, observation `herdCare:[{herdId:'H-001',due:[],neglected:false,withdrawalTicks:0,housingHeadroom:null}]`, health `100→95.5→91→81.16`, head `60→56→52→39`. probe7 to the year boundary: `startHead:60`, `finalHead:0`, `finalHealthPct:0`, `firstDue:null`, `firstHerdAlertInObservation:null`, first head loss `0:1:afternoon`. probe4b: `nonempty.herdCareDue:0` across all 1460 phases.

**Impact:** the dedicated actionable readiness slice promised by `lat.md/tools.md#Observations` ("per-herd care-due reasons … do not need hidden-state lookups") is cosmetic for the default opening; the agent loses its entire starting flock without a care task ever appearing in `readiness`.

**Fix:** in `buildObservation`, synthesise `due` strings (`feed_reserve_empty`, `water_reserve_empty`, `health_below_70`) from the same state truth that admitted the herd, and pass an `enablingTool` (`manage_livestock`/`manage_water`/`manage_herd_work`); add `feedReserveKg`, `waterReserveL` and `healthPct` to `HerdCareObservation`; add a seed-1 regression asserting a non-empty `due` while a reserve is zero and before the first head loss.

---

## F2 — High: the `storage` active domain has no observation slice

**File/symbol:** `src/farmbench/engine/active-domains.ts#activeDomains:11-35` adds `storage` when `state.structures.length>0`, and `machinery` when `state.machinery.machines.length>0`. `src/farmbench/engine/observe.ts#Observation:444-612` / `#buildObservation:1208-1346` has no `inventory`, `storage`, `structures` or `parcel` field; `machinery` appears only as `capacity.machineSlots`.

**Live-caller chain:** `activeDomains` → `buildObservation#domains:1223` → `get_observation` → dispatcher → prompt. The read tools exist independently (`src/farmbench/tools/registry/observe.ts#get_inventory:333`, `#get_financial_report:513`), but nothing in the observation names them.

**`--seed 1` probe:** probe1 `domains=['farm','livestock','machinery','storage']` and `activeDomains` identical, but `observationKeys` (31 keys) contains no inventory/storage/machinery-detail key. probe4b `domainSets=['farm,livestock,machinery,storage']` for the whole year.

**Impact:** a text-only agent is told an enterprise is active but cannot see its saleable lots, storage capacity or machine condition in the primary view; it must guess auxiliary tool names.

**Fix:** add additive, seam-gated `inventory` (lot ids/product/quantity/grade + `enablingTool`) and `storage`/`machinery` slices to `buildObservation`, keyed off `activeDomains`, keeping absent seams canonically omitted.

---

## F3 — High: a deadline names `file_labour_compliance`, but that tool is absent from the prompt's 200-name tool list

**File/symbol:** `src/farmbench/engine/observe.ts#namedDeadlines:1842-1857` sets `enablingTool:'file_labour_compliance'` for unfiled labour requirements. `src/farmbench/providers/prompt.ts#visibleToolNames:165-176` builds the text tool line from expansion/opportunity tools first and slices to `MAX_PROMPT_TOOL_NAMES = 200` (line 144).

**Live-caller chain:** `buildObservation#deadlines` → `get_observation` → observation body in `buildDayPrompt:293`; `file_labour_compliance` is registered at `src/farmbench/tools/registry/compliance.ts:714` but is not in the priority set.

**`--seed 1` probe:** probe8 — `availableNamesCount:200`, `namedToolCount:12`, `namedToolsMissingFromPromptLine:['file_labour_compliance']`, `getObservationListed:true`.

**Impact:** the only tool the observation tells the agent to use for an actionable deadline is invisible to a text-only caller, so the slice cannot be acted on without guessing.

**Fix:** in `visibleToolNames`, seed `priority` from **every** enabling tool named anywhere in the observation (`opportunities[].tool`, `deadlines[].enablingTool`, `notices[].enablingTool`, `alerts[].requires`, readiness/cash-flow tools) before the 200-name slice; add a seed-1 test that all observation-named enabling tools appear in the `Available tools:` line.

---

## F4 — Medium: most notices, two deadline kinds and two alert families carry no enabling tool

**File/symbol:** `src/farmbench/engine/observe.ts#noticeEnablingTool:2165-2179` maps only 5 codes; `#obligationDeadline:1461-1473` and `#scheduledDeadline:1656-1671` never set `enablingTool`; the event mapping in `#buildObservation:885-892` and `workWindowAlerts` produce alerts without `requires`.

**Live-caller chain:** `buildObservation#notices/deadlines/alerts` → `get_observation` → dispatcher → prompt; the same fields feed `observationDelta` (`src/farmbench/engine/observe.ts#observationDelta:1383-1458`).

**`--seed 1` probe:** probe4b over 1460 phases — `noticesWithoutTool` (15 codes): `CHAIN_WINDOW_CLOSING`, `CHAIN_WINDOW_OPEN`, `COLD_STRESS_DANGER`, `COMPOUND_EVENT_FACTOR`, `ESTIMATED_TAX_PAYMENT_DUE`, `EVENT_BREAKDOWN`, `EVENT_COLD_SNAP`, `EVENT_FORAGE_FAILURE`, `EVENT_PEST_OUTBREAK`, `EVENT_THEFT`, `GRID_OUTAGE_REPORTED`, `HERD_ATTRITION`, `HUSBANDRY_DISCIPLINE`, `MARKET_REPORT`, `WELLBEING_STATUS`; `deadlinesWithoutTool:['lease_notice','lease_renewal']`; `alertsWithoutTool:['event','workwindow']`.

**Impact:** an agent that reads these slices sees a fact without a recovery path, contrary to the enabling-tool convention used for work orders and breakdowns in `lat.md/tools.md#Observations`.

**Fix:** extend `noticeEnablingTool` with a code→tool table (e.g. `ESTIMATED_TAX_PAYMENT_DUE`→`pay_estimated_tax`, `GRID_OUTAGE_REPORTED`→`report_grid_outage`, `HERD_ATTRITION`→`manage_livestock`, `MARKET_REPORT`→`manage_markets`); set `enablingTool` in `obligationDeadline`/`scheduledDeadline` from item kind (`renegotiate_lease` for lease items); add `requires` to event/work-window alerts or mark them `informational:true`.

---

## F5 — Medium: `readiness`, `pendingInputs` and `cashFlow` are visible but name no acting tool

**File/symbol:** `src/farmbench/engine/observe.ts#Observation:479-550` defines `cashFlow`, `pendingInputs`, `readiness` with no `enablingTool`; `#buildObservation:1098-1107` emits the only cash pointer ("call `project_cash_flow` to plan cover"), and `project_cash_flow` (`src/farmbench/tools/registry/finance.ts:879`) is a read-only planner. `cancel_input_order` exists at `src/farmbench/tools/registry/inputs.ts:303` but is not named.

**Live-caller chain:** `buildObservation` → `get_observation` → dispatcher → prompt; `cashFlow` is derived from `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, the same source as `get_upcoming_obligations` (`src/farmbench/tools/registry/finance.ts:825`).

**`--seed 1` probe:** probe2 — `obsCrewEnablingToolField:false`, `obsHerdCareEnablingToolField:false`, `pendingInputEnablingToolField:false`; `cashStressedAlert` message names only `project_cash_flow` when `cashCents=-500000` makes `critical:true`. probe1/probe4b show the slices present but with no tool pointers.

**Impact:** the agent can observe a due input order or a payable wall but cannot tell which tool cancels, borrows or pays without consulting `lat.md/finance.md` or source.

**Fix:** add `enablingTool` fields to `CrewReadinessObservation`, `HerdCareObservation`, `pendingInputs` rows and `cashFlow`; make the cash alert name a mutation tool (`borrow_operating_line`/`pay_estimated_tax`) alongside `project_cash_flow`; fire the alert when `runwayDays !== null`, not only when cash is negative.

---

## F6 — Medium: the prompt body cache serves stale round budgets across rounds

**File/symbol:** `src/farmbench/providers/prompt.ts#render:246-266` keys `OBSERVATION_BODY_CACHE` by `[observability, perturbation, transcript.length, session.transcript.length]` — no `rounds`, and transcript content reduced to lengths. Contrast `src/farmbench/engine/observe.ts#observationCacheKey:58-81`, which correctly includes every transcript entry and `rounds`.

**Live-caller chain:** `buildDayPrompt:216-233` calls `cachedObservation` (fresh) → `:263-266` `render()` serialises and caches → `:293` the stale body is inserted into the prompt → provider session.

**`--seed 1` probe:** probe9 — header advances to `round 1/5` and `round 2/5` while `Observation.rounds` body stays `{used:0,left:5,max:5}`; `stale:true`.

**Impact:** the agent's stated remaining-round budget can be wrong, so it may batch too few reads or misjudge when a phase will close — a changed decision hidden by a stale snapshot.

**Fix:** include `rounds.used/left/max/phase`, the observation `tick`, and a transcript content fingerprint in the `OBSERVATION_BODY_CACHE` key (or reuse `observationCacheKey`); add a two-round regression test on the body's `"rounds":{"used":…}` value.

---

## F7 — Low: the observe tool's provider schema advertises 334 irrelevant mutation arguments

**File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376-383` always merges `COMMON_TOOL_ARG_KEYS` (`:251`) into a tool's keys; `src/farmbench/tools/registry.ts#buildFallbackSchema:238-243` turns them into schema properties; `get_observation` in `src/farmbench/tools/registry/observe.ts:247-274` has no hand-written `inputSchema` and `readOnly` is undefined.

**Live-caller chain:** `exportToolSchemas()` → `src/farmbench/providers/prompt.ts#providerToolsForSession:469-489` → native provider tool list; `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`) enforces the same closed key set.

**`--seed 1` probe:** `bun -e "…exportToolSchemas()…"` → `schemaProps:334`, `additionalProperties:false`, `required:null` for `get_observation`, including keys such as `mm`, `headCount`, `insuredAcres`, `appealDay`.

**Impact:** a native caller is offered a misleading 334-key contract for a no-argument read, and provider context is spent on irrelevant schema text.

**Fix:** declare an empty closed `inputSchema` on `get_observation` and set `readOnly:true`; more generally, exempt zero-argument read tools from the `COMMON_TOOL_ARG_KEYS` merge in `fallbackArgKeysFor`.

---

## F8 — Low: `get_observation` is the only read tool blocked during reflection

**File/symbol:** `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497` explicitly returns false for `tool.name === 'get_observation'` (line 494) while allowing all other `get_*` tools, memory tools, `reflect` and `end_day`.

**Live-caller chain:** `invokeToolCore:1098-1122` checks `availableToolsForSession` → rejects with `PHASE_NOT_ALLOWED`; `lat.md/agent-readiness.md#Agent readiness audits` states the read-only-tools-in-reflection gap was closed.

**`--seed 1` probe:** probe5 — at `0:2:morning` with `phase:'reflection'`, `get_observation` returns `ok:false, code:'PHASE_NOT_ALLOWED'`, as does `end_phase`, and the clock stays at tick 4 until `reflect` rounds elapse.

**Impact:** the agent cannot re-read its ground-truth view in the phase where it is asked to reflect, breaking the otherwise consistent "all reads available" contract.

**Fix:** remove line 494 so `get_observation` is allowed like other read tools, or document the exception in `lat.md/tools.md#Observations` and expose a reflection-safe observation view.

---

## F9 — Low: opportunity cap contradicts the published contract

**File/symbol:** `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45` is 8 and is applied at `:1216`; `lat.md/tools.md#Observations:25` documents "up to four".

**Live-caller chain:** `buildObservation:1120` → `visibleProfitOpportunities` → `Observation.opportunities`; the same catalog is published by `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:27` and prioritised in `src/farmbench/providers/prompt.ts#visibleToolNames:171-173`.

**`--seed 1` probe:** probe1 `opportunitiesLen:8`; probe4b `max.opportunities:8`, 9 distinct ids over the year.

**Impact:** documentation understates the agent-visible slice by 2×, so an agent/designer reasoning from the docs misjudges the budget and rotation.

**Fix:** set `MAX_OBSERVED_OPPORTUNITIES = 4` or update `lat.md/tools.md#Observations` to eight, and keep `get_profit_levers`/prompt priority docs consistent.

---

## F10 — Low: prompt window overflow is reported but not enforced

**File/symbol:** `src/farmbench/providers/prompt.ts#buildDayPrompt:297-388` computes `maxPromptChars` and applies six trim steps, but no step guarantees the final prompt length; `window.overflow` is merely recorded at `:399`.

**Live-caller chain:** `runProviderDay` (`src/farmbench/providers/session.ts`) calls `buildDayPrompt` with `discoverObservationChars(session.run)`; the returned prompt is sent to the provider.

**`--seed 1` probe:** probe3 — `maxObservationChars:2500`, `window.overflow:true`, `trimmedSections:['yesterday']`, emitted `promptChars:9962`. Full-window case emitted 11,973 chars with `overflow:false`.

**Impact:** `lat.md/tools.md#Observations` ("trims it to the discovered context window") is untrue; a context-limited text caller receives more than its declared budget even though completeness happens to be preserved.

**Fix:** after the trim steps, either hard-cap the observation body with an explicit list of dropped slices in `window`, or correct the docs to describe overflow reporting rather than a guaranteed trim.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Herd-care `due` empty while seed-1 herd drops 60→0 head with zero feed/water reserves |
| F2 | High | `storage` active domain has no observation slice (no inventory/structures view) |
| F3 | High | `file_labour_compliance` named by a deadline but absent from the 200-name prompt tool list |
| F4 | Medium | 15 notice codes, `lease_notice`/`lease_renewal` deadlines, event/workwindow alerts have no enabling tool |
| F5 | Medium | `readiness`, `pendingInputs`, `cashFlow` carry no acting tool; cash alert names a read-only planner |
| F6 | Medium | Prompt body cache serves stale `rounds` across rounds (key omits rounds, uses length-only transcript) |
| F7 | Low | `get_observation` schema advertises 334 irrelevant mutation arguments |
| F8 | Low | `get_observation` blocked in reflection while other read tools are allowed |
| F9 | Low | Opportunity cap is 8 in code, documented as four |
| F10 | Low | `buildDayPrompt` reports overflow but emits a prompt 4× the declared window |
