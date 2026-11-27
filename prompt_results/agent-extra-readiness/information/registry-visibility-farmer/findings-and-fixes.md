# Findings and fixes — registry-visibility farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/script probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and preserved under `probes/`. No Critical finding: the loop is functional, but discovery/gating consistency and decision-relevance are defective.

---

## F1 — High: `Available tools:` line drops both callable info tools for 3 of 4 phases

**File/symbol:** `src/farmbench/providers/prompt.ts#visibleToolNames:166-176` applies `.slice(0, MAX_PROMPT_TOOL_NAMES)` with `#MAX_PROMPT_TOOL_NAMES:144 = 200`; invoked at `#buildDayPrompt:282`. The priority head (`:170-175`, `EXPANSION_TOOL_NAMES` + profit-lever tools) pushes the info tools past the cap.

**Live-caller chain:** `src/farmbench/providers/session.ts#runProviderDay:481` (native schemas) and the prompt builder at `buildDayPrompt:282` → `visibleToolNames` → `availableTools(session)` (`src/farmbench/runner/dispatcher.ts#availableTools:1453-1469`) → `availableToolsForSession:482` → `availableToolsForState`. So text discovery and native schemas start from the same gated set; only the 200-name truncation differs.

**`--seed 1` probe:** `probes/out-visibility.json` — morning/afternoon/evening `counts.listedText:200`, both tools `inTextLine:false`, yet `nativeSchema:true` and invocation `ok:true`; night `listedText:164` and both `inTextLine:true`. `probes/out-envelopes.json` shows `get_observation` has no tool-list key (`hasAvailableTools:false`).

**Impact:** A text-only provider (whose only schema-free discovery is the `Available tools:` line inside a 12k-character window) cannot discover `get_info_network` or `scout_field_visit` for morning/afternoon/evening even though they are callable. The prompt's section 4 explicitly calls a callable tool missing from discovery a defect. `lat.md/providers.md#Prompt module:41` acknowledges the 200 cap but not that it silently removes the audited info tools.

**Fix:** (1) add the info/observation tools (`get_info_network`, `scout_field_visit`, `get_observation`, `get_profit_levers`) to the `priority` set in `visibleToolNames` so they survive the cap; (2) add a bounded `infoTools` view to `src/farmbench/engine/observe.ts#buildObservation` so the observation surface also discloses callable info tools; (3) add a regression test that every `readOnly`/`get_` tool in `availableTools(session)` appears in the prompt's `Available tools:` line in all interactive phases.

---

## F2 — High: `scout_field_visit` is advertised at night but invocation is rejected `PHASE_NOT_ALLOWED`

**File/symbol:** declaration `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:519-528` (`phase:'*'`, not `readOnly`, no state predicate). Phase expansion `src/farmbench/tools/registry.ts#TOOLS_BY_PHASE:426-442` + `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase:118-126` put it in every phase. The rejection is `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022`.

**Live-caller chain:** discovery `providerToolsForSession` (`src/farmbench/providers/prompt.ts#providerToolsForSession:470-489`) ← `availableTools(session)` ← `availableToolsForSession:482-497` ← `availableToolsForState`; invocation `invokeTool:803` → `invokeToolCore:881`. The envelope factory `envelope:587-620` attaches `availableTools: availableTools(session)` (`:618`) — so the failed response itself lists the tool it just rejected.

**`--seed 1` probe:** `probes/out-visibility.json` night — `visibility.scout_field_visit = {availableState:true, availableSession:true, providerVisible:true, nativeSchema:true, inTextLine:true}` but `invocations.scout_field_visit.ok:false`. `probes/out-envelopes.json` — `night.scout` has `code:'PHASE_NOT_ALLOWED'`, `status:'rejected'`, `data.reason:'night is non-interactive; commit actions before end_phase'`, while `availableToolsIncludesScout:true` and `availableToolsCount:164`.

**Impact:** An advertised-but-uncallable info tool at night. The registry, the phase index, native schema emission, the text discovery line, and the dispatcher's own `availableTools` field all say "callable"; the guard says "not allowed". This is the exact advertised/uncallable seam the audit targets (prompt section 4). The pattern affects all `phase:'*'` mutation tools, not just this one.

**Fix:** (1) in `availableToolsForState` (`registry.ts:471-490`), exclude non-read-only, non-`get_` tools when `phase === 'night'` (mirror the dispatcher guard's predicate at `invokeToolCore:1005-1006`); this makes gating, native schemas, text line and callability agree in one place. Alternatively narrow `scout_field_visit` to `phase:'morning/afternoon/evening'`. (2) add `lockedUntilPhase:'next phase'` to the night rejection (F3-adjacent). (3) add a parity test that every tool in `availableTools(session)` for a phase is callable without `PHASE_NOT_ALLOWED` in that phase.

---

## F3 — Medium: `canonicalToolCode` is documented but has no live caller, and normalizes result codes — not tool names

**File/symbol:** `src/farmbench/tools/tool-codes.ts#canonicalToolCode:511-517` maps `LEGACY_TOOL_CODE_ALIASES` for result codes; documented in `lat.md/tool-domains.md#Result codes:23` and `lat.md/error-model.md#Tool result codes:17`.

**Live-caller chain:** none in `src/`. Repository grep found only its definition, a doc comment (`tool-codes.ts:17`), and tests (`tests/unit/tools/boundary.test.ts:37,103-105,281`). Its live siblings are `isKnownToolCode:520-528` and `requireToolResultCode:503-508`, called by `src/farmbench/runner/dispatcher.ts#envelope:601` — which bypasses `canonicalToolCode`. No `canonicalToolName` exists in discovery or dispatch.

**`--seed 1` probe:** `probes/out-visibility.json` `canonicalProbe` — `UNKNOWN_TOOL→NOT_FOUND`, `INSUFFICIENT_FUNDS→INSUFFICIENT_CASH`, confirming it is a result-code normalizer; a tool name passed in is returned unchanged.

**Impact:** The audit's "canonical alias" stage is a no-op: no advertised alias is resolved to a canonical tool name anywhere. The docs advertise alias-normalization plumbing that production never executes, and `scout_field` vs `scout_field_visit` remain an unresolved tool-name ambiguity.

**Fix:** (1) call `canonicalToolCode(code)` inside `requireToolResultCode`/before `toolStatusForCode` at `dispatcher.ts:594-601` and add a regression test that a legacy alias reaches the canonical code through `invokeTool`; (2) if tool-name aliasing is intended, add `canonicalToolName` used by `findTool`; otherwise remove `canonicalToolCode` from the docs/public barrel.

---

## F4 — Medium: paid `scout_field_visit` evidence does not change the spray decision it is documented to inform

**File/symbol:** `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:69-80` omits `treatment`; `src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock:95-122` only blocks when `latest.treatment.treat === false`; the decision-bearing `treatment` is written only by `scout_field` at `field-work.ts:613-621`.

**Live-caller chain:** `scout_field_visit` (`info-economy.ts:522`) → `createScoutingRecord` → `toScoutingObservationState` → `appendFieldScoutingObservation` → `field.scoutingHistory`; `sprayThresholdBlock` ← spray tool path (`field-work.ts:95`). `lat.md/precision-agronomy.md#Scouting:9-11` promises scouting reveals decision-useful truth.

**`--seed 1` probe:** `probes/out-treatment.json` — observation keys `[day,id,pressure,source,uncertainty,yearIndex]`, `hasTreatment:false`. `probes/out-scouting-store.json` — cash 10,000,000→9,997,500, field history 0→1, `get_info_network` scouting entries 1. The tool settles money but produces no field the decision reads.

**Impact:** Information gathered through the visible info tool does not change a decision (prompt section 3 stage 8); the decision-relevant scouting is a different, free tool. A rational agent paying for `scout_field_visit` gains no spray-gating benefit over `scout_field`.

**Fix:** derive and store a `treatment` decision in `toScoutingObservationState` from the record's pest values via `pestTreatmentDecision` (reuse `field-work.ts:1438`), so `sprayThresholdBlock` honors the paid visit; add an end-to-end seed-1 test asserting the visit can trigger `BELOW_ACTION_THRESHOLD`.

---

## F5 — Low: `get_observation` carries no callable-tool list; discovery is prompt-only

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` has no `availableTools`/tool-list key; the sole `Available tools:` line is `src/farmbench/providers/prompt.ts#buildDayPrompt:282`.

**Live-caller chain:** `get_observation` tool (`src/farmbench/tools/registry/observe.ts`) → `buildObservation`; prompt line via `runProviderDay` → `buildDayPrompt` → `visibleToolNames`.

**`--seed 1` probe:** `probes/out-envelopes.json` `observation` — 33 keys, `hasAvailableTools:false`, `hasToolList:false`.

**Impact:** The audit premise that `get_observation` carries an `Available tools:` line is false. A text-only agent whose main sense is the observation has no in-band way to learn which info tools are callable; it depends entirely on the truncated prompt line (F1).

**Fix:** add a compact `infoTools`/`availableTools` array to `buildObservation` listing the currently callable read-only info tools, so discovery is available on the observation surface as well as the prompt.

---

## F6 — Low: `scout_field_visit` is declared in `info-economy.ts`, not `observe.ts` as the lens assumes

**File/symbol:** `get_info_network` at `src/farmbench/tools/registry/observe.ts:1203`; `scout_field_visit` at `src/farmbench/tools/registry/info-economy.ts:522`. Both carry `domain:'observe'`, which is why the prompt's `lat.md/tool-catalog.md#Observation and memory:11` phrasing was read as co-location.

**Live-caller chain:** registry assembly `src/farmbench/tools/registry.ts#TOOL_REGISTRY:360-408` spreads `observeToolEntries` and `infoEconomyToolEntries`; `lat.md/tool-domains.md#Registry groups:11` cites `observe.ts#observeToolEntries` for "common groups".

**`--seed 1` probe:** `probes/out-visibility.json` `registryDecl` confirms both tools are declared and non-placeholder; grep located their definitions in two different modules.

**Impact:** A source-grounding mismatch: an agent following `observe.ts#observeToolEntries` alone cannot find the paid scouting declaration. Minor, but it undermines precise file/symbol citation for this lens.

**Fix:** update the audit/lens citation to `info-economy.ts#scout_field_visit`, or co-locate both info tools in `observe.ts` and re-point `lat.md/tool-catalog.md#Observation and memory`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | 200-name `Available tools:` cap drops both callable info tools in morning/afternoon/evening |
| F2 | High | `scout_field_visit` advertised in night discovery but rejected `PHASE_NOT_ALLOWED` |
| F3 | Medium | `canonicalToolCode` has no live caller and maps result codes, not tool names |
| F4 | Medium | Paid scouting record has no `treatment`, so it does not change the spray decision |
| F5 | Low | `get_observation` exposes no callable-tool list; discovery is prompt-only |
| F6 | Low | `scout_field_visit` declared in `info-economy.ts`, not `observe.ts` as assumed |
