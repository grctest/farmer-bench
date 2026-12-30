# 05 — Event flags

**Stage question:** does attending an event grant a knowledge flag that reaches
the decision path?

## What works

- `FARM_EVENT_OFFERS` (`info-network.ts:638`) lists 5 events with
  `eventId`, `phase`, `ownerHours`, `feeCents`, `flagId`.
- `attendEvent` (`info-network.ts:596`) validates phase, owner hours and cash
  before returning an `AttendedEvent` with `recorded: true`.
- `infoEventsToolEntries` (`tools/registry/info-events.ts:25`) turns that into
  a state mutation: it debits `payCash`, adds `addOwnerHours`, and appends the
  `flagId` to `state.extendedSystems.infoNetwork.knowledgeFlags`.
- Knowledge flags are read by the observation (`observe.ts:5726` via
  `knowledgeFlagReadouts`) and by `get_advice` (`info-advice.ts:599`).

## Runtime probe (seed 1, morning)

- `attend_event { eventId: "resistance_management_workshop" }` → `WRONG_PHASE`
  with `detail: "event runs in afternoon"`.
- `attend_event { eventId: "grain_rescue_training" }` → `OK`,
  `attendance: { eventId: "grain_rescue_training", ownerHoursCost: 3,
  feeCents: 6000, flagId: "grain_rescue_training", recorded: true }`,
  `knowledgeFlags: ["grain_rescue_training"]`.
- State after: cash `9,994,000` (from `10,000,000`), `workedHoursToday: 3.25`.
- Repeating the same event → `ALREADY_ATTENDED`.
- Advancing to afternoon (`end_phase`) then attending
  `resistance_management_workshop` → `OK`, flags
  `["resistance_management_workshop"]`.
- `get_observation().data.info` becomes present after attendance and contains
  `knowledgeFlags: [{ flagId: "grain_rescue_training", reduction: 0.25,
  appliedFidelityMultiplier: 0.75, appliedTerm: "advice-error-band",
  appliesTo: "advice-fidelity", expiresAt: null,
  enablingTool: "attend_event" }]` and `eventOffers` with
  `flagReduction`/`alreadyAttended`.
- `get_info_network` after attendance: `knowledgeFlags: ["grain_rescue_training"]`,
  `catalogue.events` 5, `rumours: 0`.

## What is broken or missing for an AI agent

1. **The flag grant is state, not a KB record.** The `AttendedEvent.recorded`
   comment says "Recorded in the KB so the agent can recall attendance", but
   the tool only appends the flag id to `knowledgeFlags`
   (`info-events.ts:103-109`). No day/timestamp, event record or memory entry
   is persisted. `knowledgeFlagReadout.expiresAt` is always `null`
   (`info-network.ts:741`) — flags are permanent and there is no re-attend
   path.
2. **The event calendar is only visible after the info slice appears.**
   `informationNetworkSnapshot` returns the raw catalogue (no `flagReduction`),
   and `eventOfferReadouts` only appears once `state.extendedSystems.infoNetwork`
   exists (see 01-orientation). A day-1 agent can call `get_info_network` to see
   events and phases but cannot see what each flag reduces.
3. **The flag's effect is global, not source-specific.** The `attend_event`
   description says "tightens the error band of advice from the relevant
   source" (`info-events.ts:32-36`), but `get_advice` multiplies
   `adjustedRiskRate(1, info.knowledgeFlags)` into the fidelity of *every*
   source/topic (`info-advice.ts:592-600`). `grain_rescue_training` therefore
   changes a weather-service read or market-analyst read as well.

## Fixes

- Persist an attendance record (eventId, yearIndex, day, phase) alongside the
  flag, or change the `AttendedEvent.recorded` comment to match the flag-only
  persistence.
- Surface `eventOfferReadouts` in `informationNetworkSnapshot` so the
  calendar and reductions are visible before any attendance.
- Either gate the reduction by source kind (map `flagId` → advised source
  kinds) or correct the tool description and `lat.md` to say the flag tightens
  all advice reads.

## Evidence

- `source-verified`: `info-network.ts:596-680`, `info-network.ts:686-795`,
  `tools/registry/info-events.ts:25-120`, `tools/registry/info-advice.ts:592-600`,
  `engine/observe.ts:5726-5729`, `tools/registry/info-economy.ts:148-149`.
- `runtime-probed`: P3 in [verification.md](verification.md).
