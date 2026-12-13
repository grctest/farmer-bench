# Stage 5 - Event flags

Verdict: **works**. Attending an event is a real paid, hour-consuming mutation
that grants a permanent flag.

## What the stage promises

Attending an event should grant a knowledge flag that reaches the decision path.

## What the code does

- `src/farmbench/engine/info-network.ts#FARM_EVENT_OFFERS` (595-631) lists five
  events with owner hours (1-4), fees (2,500-9,000 cents), a flag id and a phase
  (morning/afternoon/evening).
- `attendEvent` (553-592) rejects `WRONG_PHASE`, `NO_OPERATOR` and
  `INSUFFICIENT_FUNDS`, else returns a recorded attendance.
- The tool (`src/farmbench/tools/registry/info-events.ts:33-85`):
  - rejects unknown ids with `UNKNOWN_ID` and the available list (40-48),
  - rejects a duplicate flag with `ALREADY_ATTENDED` (50-56),
  - charges cash through `payCash` (66-70) and owner hours through
    `addOwnerHours` (77),
  - appends the flag to `info.knowledgeFlags` via `withInfo` (71-79).
- Test evidence: `tests/unit/tools/information-economy.test.ts:439-451` asserts
  cash decreases, the flag is persisted and worked hours increase.

## What works

- Real state mutation: ledger, wellbeing hours and the flag list all change.
- Flags are bounded to the five catalogued events and cannot be bought twice.

## Notes

- `attendEvent` checks phase against the offer, while the tool itself is
  phase `*`; an event outside its phase fails cleanly with `WRONG_PHASE`.
- Runtime: **not re-probed**; the unit test above is the existing evidence.
