# Stage 5 — Event flags

**Question:** does attending an event grant a knowledge flag that reaches the decision path?

**Docs:** `lat.md/information-programs.md#Advice and rumours` (`FARM_EVENT_OFFERS` and `attendEvent` model event attendance; flags are permanent and "price what better information removes"), `lat.md/tool-plumbing.md#Information economy` (`attend_event` grants a permanent flag in exchange for owner hours and a fee).

## What works (source-verified)

- `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` registers `attend_event` at order 85, phase `'*'`. The handler resolves the offer with `farmEventOffer`, rejects unknown ids with `UNKNOWN_ID`, rejects repeats with `ALREADY_ATTENDED`, and calls `attendEvent(offer, { ownerHoursAvailable: 16 - ownerHoursToday, cashCents, currentPhase })` (lines 63–92).
- On success the handler **really mutates state**: `payCash(state, feeCents, 'Event attendance: …')` posts a `professional_fees` debit / `cash` credit and recomputes `finance.cashCents` (`info-common.ts#payCash` lines 55–82); `addOwnerHours(paid, ownerHoursCost)` increments `wellbeing.workedHoursToday` (`info-common.ts#addOwnerHours` lines 39–52); `withInfo(..., { ...info, knowledgeFlags: flags })` persists the flag id into `extendedSystems.infoNetwork.knowledgeFlags` (`info-events.ts` lines 101–109). This is settlement-grade mutation, not a notice-only result.
- `src/farmbench/engine/info-network.ts#attendEvent` (lines 537–576) gates on phase, owner hours and cash with explicit codes `WRONG_PHASE`, `NO_OPERATOR`, `INSUFFICIENT_FUNDS`; `FARM_EVENT_OFFERS` (lines 579–615) publishes five events with fees 2,500–9,000¢ and owner hours 1–4, each carrying a `flagId`. `KnowledgeFlagReadout.expiresAt` is `null` — flags are permanent (lines 658–673).
- The persisted flag is immediately visible: `src/farmbench/engine/observe.ts#buildObservation` calls `knowledgeFlagReadouts(infoNetwork.knowledgeFlags ?? [])` (line 4153) and `eventOfferReadouts(...)` (line 4156), and `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` publishes `knowledgeFlags` (line 149). Dashboard: `src/_elysia/app/src/sessions/observation.ts` lines 3784–3789.

## What reaches the decision path

- The one and only live consumer chain is:
  `attend_event` → `infoNetwork.knowledgeFlags` → `src/farmbench/tools/registry/info-advice.ts#get_advice.invoke` → `adjustedRiskRate(1, info.knowledgeFlags ?? [])` (line 567) → `src/farmbench/engine/info-network.ts#adjustedRiskRate` (lines 644–656) → `knowledgeFlagReduction` (lines 626–642) → `fidelityMultiplier` (lines 557–569) → `adviceObservation` / `publishedForecast` (lines 598–608).
- This changes the returned advice `value` and `errorBand` and is echoed as `observationFidelity` (line 773). So a flag *is* observable in a tool result — but the doc's own `KnowledgeFlagReadout.appliesTo` is `'advice-fidelity'` (line 669) with the comment "no field risk rate is adjusted by them" (lines 666–668). See stage 6.

## What is broken or missing for an AI agent

- The `attend_event` description promises "a permanent knowledge flag that reduces the relevant risk rate" (`info-events.ts` line 32). No "relevant risk rate" exists for any of the five flags — `KNOWLEDGE_FLAG_REDUCTION` (0.05–0.25) is applied only to the advice-fidelity multiplier, never to a pest/disease/weather/equipment/finance risk authority. The agent pays a real fee for a precision-only benefit.
- Event phase gating is strict: `pesticide_licence_course` and `grain_rescue_training` are `morning`, `resistance_management_workshop` is `afternoon`, `cdl_renewal_clinic` and `financial_management_course` are `evening`, while the tool is `'*'`. An agent that calls `attend_event` in the wrong phase gets `WRONG_PHASE` rather than a hint; `eventOfferReadouts` publishes `phase` so this is discoverable but not enforced by the schema.

## Fix

1. Change the `attend_event` description to "tightens the precision of paid advice reads (`appliesTo: advice-fidelity`); it does not reduce a field risk rate" — or implement a real risk-rate consumer (stage 6 fix).
2. Publish the event `phase` in the `UNKNOWN_ID`/`WRONG_PHASE` result data so an agent can retry in the correct window (the catalog already carries it).
3. Keep the fee/hours/flag state mutation exactly as-is; it is the honest part of this loop.

**Evidence labels:** source-verified (file/symbol cited); callers enumerated by grep across `src/farmbench`. No runtime probe.
