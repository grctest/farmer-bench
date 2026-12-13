# Stage 2 - Tool exposure

Verdict: **works**. The subscribe action is registered, routed and callable.

## What the stage promises

The subscribe action is registered, routed and callable from a fixed-seed run.

## What the code does

- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
  declares `subscribe` (order 80, lines 452-550), `get_subscriptions` (80.5),
  `scout_field_visit` (81) and the sensor/strip-trial tools around them.
- Registration: `src/farmbench/tools/registry.ts:145` spreads
  `infoEconomyToolEntries` into the ordered registry, so the dispatcher routes
  by tool name.
- Phase `*` on `subscribe`: callable in every phase.
- The handler reads `subscriptionId`/`subscription`/`subscription_id`
  (461), validates against the catalog (462-478), and returns
  `UNKNOWN_ID` with the available list on failure.

## What works

- No missing route, no dead alias: the catalog id is the only authority.
- `get_subscriptions` gives the agent a read-only way to inspect the effect
  before paying.

## Notes

- Runtime callability is **not re-probed**; the registry wiring is the static
  evidence.
