# Findings and fixes — rumour reliability & knowledge-flag effect

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and preserved under [`evidence/`](evidence/).

---

## F1 — Critical: knowledge-flag risk reduction is export-only; `attend_event` pays for a cosmetic label

**File/symbol:** `src/farmbench/engine/info-network.ts#knowledgeFlagReduction:485` and `#adjustedRiskRate:494-505`. The reduction table `KNOWLEDGE_FLAG_REDUCTION:476-482` prices five flags (0.05–0.25). The tool description promises "grants a permanent knowledge flag that reduces the relevant risk rate" (`src/farmbench/tools/registry/info-events.ts#invoke:31-32`).

**Live-caller chain:** the only internal edge is `adjustedRiskRate:502` calling `knowledgeFlagReduction`. Whole-repo grep for both names finds only their definitions, that internal edge, re-exports at `src/farmbench/public/engine.ts:267,587` and `src/farmbench/public/engine-misc.ts:81,87`, and one unit test (`tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:17-21,428-440,467`). **Zero production callers.** Read side of the flag: `knowledgeFlags` appears only at `src/farmbench/engine/state/types.ts:229`, the `attend_event` writer (`info-events.ts:50,73,74,78`), and two status echoes (`info-economy.ts#informationNetworkSnapshot:132`, `info-advice.ts:230`).

**`--seed 1` probe:** `invokeTool(session,'attend_event',{eventId:'grain_rescue_training'})` → `OK`, cash `10000000 → 9940000`, `knowledgeFlags: ['grain_rescue_training']`, second call `ALREADY_ATTENDED`; `get_info_network` echoes the flag; but `adjustedRiskRate(0.2,[flag]) = 0.15` is reachable only by direct call — no engine path consumes it. Candidate risk paths `application-constraints.ts#resistanceFactorAfterSpray:1307`, `task-assignments.ts#cdlGateForHaul:274`, `safety-system.ts#safetyIncidentRate:6`, `harvest.ts#harvestGrade:80` reference neither flags nor `infoNetwork`.

**Impact:** the central guarantee under audit — "event knowledge flags actually change decisions" — is false. The agent pays real cash and hours for a label that changes no risk rate, work order or settlement, so a profit-seeking agent will rationally ignore the mechanic.

**Fix:** (1) pass `readInfo(state).knowledgeFlags ?? []` into a live consumer per flag — `resistanceFactorAfterSpray` for `resistance_management_workshop`, haul risk/`cdlGateForHaul` for `cdl_renewal`, spray-label/safety for `pesticide_licence`, harvest-loss settlement for `grain_rescue_training`; (2) return the before/after rate in the tool result and record it in the operations log so settlement shows the change; (3) if wiring is deferred, change the tool description and `lat.md/information-programs.md#Advice and rumours` to "advisory only" and list both helpers in `scripts/unused-exports-baseline.json`.

---

## F2 — High: rumours and flags are absent from the canonical observation used for prompts

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` (31 keys, no `rumours`/`knowledgeFlags`) versus the tool-only append at `src/farmbench/engine/observe.ts:265-270`. `src/farmbench/providers/prompt.ts:216-233` builds the model prompt from `cachedObservation` (`observe.ts#cachedObservation:89,101`), not from the `get_observation` tool result.

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` (`providers/session.ts:493`) → `buildDayPrompt` (`providers/prompt.ts:216`) → `cachedObservation` → `buildObservation` → no rumour/flag field. The `get_observation` handler is a separate `invokeTool` path.

**`--seed 1` probe:** `get_observation` → `ok:true`, `toolRumourCount: 7`, item keys `[claimDay, confidence, observedDay, sourceTag, stale, stateChange, tag]`; direct `buildObservation(state,{})` → `buildObservationHasRumours:false`, `buildObservationHasKnowledgeFlags:false`, `buildObservationKeyCount:31`. No `opportunity`/`alert` in `buildObservation` names `get_observation` or `attend_event` (grep: zero matches in `observe.ts`).

**Impact:** a text-only model receives no briefing in its prompt and must independently discover and call a read tool to weigh any trust value. `lat.md/tools.md#Observations` promises the observation is the agent's ground view; for this mechanic it is not.

**Fix:** add bounded `rumours` (7 items) and `knowledgeFlags` views to `buildObservation`; add an `opportunity` naming `get_observation` and phase-eligible `attend_event` with prerequisites, reusing the existing enabling-tool pattern.

---

## F3 — Medium: contradictory rumour surfaces, unpersisted briefing, and a staleness flag that is always false

**File/symbol:** `src/farmbench/engine/state/types.ts:227` declares `infoNetwork.rumours: number`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:131` echoes it verbatim, while `src/farmbench/tools/registry/observe.ts:266` returns a `RumourItem[]`. `seededBriefingRumours(seed, year, day, claimDay = observedDay)` (`info-network.ts:249-263`) is never called with the fourth argument by its only live caller, so `rumourItem.stale` (`info-network.ts:224`, `observedDay - claimDay > 2`) is always `false`.

**Live-caller chain:** `invokeTool` → `get_observation` → `seededBriefingRumours` (`observe.ts:266-270`, seed from `dispatcher.ts#invokeToolCore:1314`); no phase tick or state writer persists the result. `readInfo` defaults to `{ rumours: 0 }` (`info-common.ts:17`).

**`--seed 1` probe:** `get_info_network.rumours = 0` (number) while `get_observation.rumours` is a 7-item array (`probe3.out.json`); `generation.allStateChangeFalse: true` and sample items show `claimDay === observedDay`, `stale: false`. After a full 1460-tick year the briefing is still generated on demand, with no stored record of what was seen.

**Impact:** an agent reading both tools sees contradictory rumour data, the advertised staleness discount cannot be exercised, and replay/evidence cannot reconstruct the briefing that drove a decision.

**Fix:** (1) generate and store the briefing once per (seed, year, day) in the `infoNetwork` extension and have both tools read that record (or rename the state field to `rumourCount` and make `get_info_network` call `seededBriefingRumours` with the session seed); (2) pass a tag-derived `claimDay` so `stale` varies; (3) require the seed from dispatcher context instead of defaulting to `'farmbench'` at `observe.ts:267`.

---

## F4 — Medium: no decision basis ties a trusted rumour or flag to a work order or settlement

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState` has no rumour/flag basis field; `src/farmbench/tools/registry` has zero tools accepting a rumour argument (grep), and `evidence/probe.out.json` → `rumourAsToolInput.toolsWithRumourArg: []`. `RumourItem.stateChange` is always `false` (`info-network.ts:193`).

**Live-caller chain:** rumours reach only `get_observation` → agent reasoning; flags reach only `attend_event` → `infoNetwork.knowledgeFlags` → status echoes. Neither reaches `runScheduler`, `applyCropWorkOrderCompletion`, `postLedgerEntry` settlement paths, or `scoreFarmRun`.

**`--seed 1` probe:** 1460-tick season completed with 7 rumours delivered at both ends; flag persists; the only settlement delta from the information loop is the −6000 attendance fee. No transcript/settlement field links confidence to an action.

**Impact:** the "evidence" stage of the audit cannot be satisfied — a fixed-seed year shows rumours were emitted, not that the trust signal drove any decision.

**Fix:** add `decisionBasis` to work orders and sale/settlement records (`{kind:'rumour'|'flag', id, confidenceAtDecision, observedDay}`), accept `rumourTag`/`flagId` on relevant decision tools, and emit an information-decision evidence row comparing claim to realized outcome.

---

## F5 — Low: reliability table and tag list are not on the public surface, and "truth rate" is not empirical

**File/symbol:** `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY:161` and `#BRIEFING_RUMOUR_TAGS:234` have no callers outside `info-network.ts` and are not re-exported by `src/farmbench/public/engine-misc.ts:86-91` (which exports `rumourItem`, `rumourTruthRate`, `rumourReliability` but not the table or tag list). `rumourTruthRate:143-148` is a clamp, not a measured frequency.

**Live-caller chain:** `RUMOUR_RELIABILITY` → `rumourReliability:172` → `rumourItem:216` → `seededBriefingRumours:249` → `get_observation`; the trust value reaches the agent only as derived `confidence`.

**`--seed 1` probe:** band scaling exact (`price 0.45 → 0.45` at draw 1, `0.23` at draw 0.5), and `rumourTruthRate(-5)=0`, `(5)=1`, `(0.37)=0.37`; no production path correlates confidence with realized claim correctness.

**Impact:** discoverability and calibration gap — external weighting code must hard-code bands, and a "0.45 truth rate" carries no statistical guarantee in the simulation.

**Fix:** export `RUMOUR_RELIABILITY` and `BRIEFING_RUMOUR_TAGS` through `public/engine-misc.ts` and regenerate `src/farmbench/api-manifest.json`; define `rumourTruthRate` from recorded per-tag outcomes or rename it to `clampRumourDraw`.

---

## F6 — Low: `attend_event` is advertised in all phases and exposes an oversized generated schema

**File/symbol:** `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries:23-32` registers `phase: '*'`, while each offer pins a phase (`info-network.ts#FARM_EVENT_OFFERS:428-464`); the four info tools share a ~250-key fallback union from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (with `additionalProperties: false`).

**Live-caller chain:** `registry.ts:119` → `infoEconomyToolEntries` (`info-economy.ts:1142`) → `infoEventsToolEntries` → dispatcher `invokeTool`.

**`--seed 1` probe:** `attend_event` is in `availableToolsForState(state,'morning')`; calling it in the morning for `resistance_management_workshop` returns `WRONG_PHASE` (`event runs in afternoon`). `exportToolSchemas()` shows `get_observation`, `get_info_network`, `get_advice` and `attend_event` all carrying the same broad key set with `eventId` present.

**Impact:** wasted agent rounds on an action that cannot succeed in the current phase, and little schema guidance for native tool callers.

**Fix:** register phase-scoped event entries or derive `phase` from `offer.phase` so availability filtering hides ineligible events; give `attend_event` a closed `{ eventId }` schema and the read tools empty schemas; list the five offer ids/phases in the tool description.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `knowledgeFlagReduction`/`adjustedRiskRate` have zero production callers; `attend_event` charges for a cosmetic flag |
| F2 | High | Rumours/flags absent from `buildObservation`; provider prompts omit the briefing |
| F3 | Medium | `get_info_network.rumours = 0` vs 7-item array; briefing unpersisted; `stale` always false |
| F4 | Medium | No decision-basis record links trust signal to work orders or settlement |
| F5 | Low | Reliability table/tag list not public; `rumourTruthRate` is a clamp, not an empirical rate |
| F6 | Low | `attend_event` callable in every phase despite per-offer phase gates; oversized fallback schemas |
