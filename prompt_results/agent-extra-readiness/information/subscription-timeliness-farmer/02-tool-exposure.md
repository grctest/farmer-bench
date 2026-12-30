# 02 — Tool exposure

Question: is the `subscribe` action registered, routed and callable from a fixed-seed `--seed 1` run?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` names
`[[src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG]]`,
`subscriptionDefinition` and `createActiveSubscription` as the closed catalog
and purchase constructor. `lat.md/tool-catalog.md` documents the public
information-economy tool family; `lat.md/tool-plumbing.md` documents the
registry routing.

## What the source does

- `src/farmbench/tools/registry/info-economy.ts` defines the `subscribe` tool
  at order 80 (`name: 'subscribe'`, `phase: '*'`), with an explicit input
  schema accepting `subscriptionId` / `subscription` / `subscription_id` and
  `action`, rejecting caller-supplied `noiseMultiplier`
  (`info-economy.ts:469–505`), and an `invoke` that:
  - parses the id with `stringArgAny`,
  - handles `action=cancel_subscription`/`cancel` with no refund,
  - resolves the offer via `subscriptionDefinition` (unknown → `UNKNOWN_ID`),
  - refuses duplicates via `hasActiveSubscription` (`ALREADY_ACTIVE`),
  - checks `MAX_SUBSCRIPTIONS` (`LIMIT_REACHED`),
  - checks cash (`INSUFFICIENT_FUNDS`) and owner hours (`NO_OPERATOR`),
  - builds the record via `createActiveSubscription`,
  - debits cash through `payCash` and adds setup hours via `addOwnerHours`,
  - writes `extendedSystems.infoNetwork.subscriptionRecords` and
    `subscriptions`.
- The registry aggregates `infoEconomyToolEntries` into the tool table
  (`src/farmbench/tools/registry.ts`); `availableToolsForState` filters by
  phase.
- Alias keys are in the shared fallback table
  (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.subscribe` includes
  `subscription`, `subscriptionId`, `subscription_id`).
- The read-side `get_subscriptions` (order 80.5) is registered beside it.

## Runtime probe (seed 1)

`probes/probe-subscription-loop.seed1.out`:

- `availableToolsForState` contains `subscribe` in **all four phases**
  (`subscribeInAllPhases: [true, true, true, true]`), plus
  `get_subscriptions` and `get_value_of_information`.
- `invokeTool(session, 'subscribe', { subscriptionId: 'market_news' })` →
  `code: OK`, `costCents: 24000`, `ownerHours: 0.25`,
  `expiresAt: { yearIndex: 0, day: 365 }`.
- Cash: `10,000,000 → 9,976,000` (`cashDeltaCents: -24000`); NAV drops by the
  same `24,000` (the prepayment is expensed, not capitalized).
- The record is persisted at `extendedSystems.infoNetwork.subscriptionRecords`
  with `noiseMultiplier: 0.65`, `costCents: 24000`, `coveredSourceIds:
  ['market_analyst']`, `lagReductionDays: 1`.
- A duplicate `subscribe` for the same id returns `ALREADY_ACTIVE`.
- After the purchase `get_observation` shows `subscriptionIds: ['market_news']`
  and `noiseMultiplier: 0.65`.

## Verdict

**Works.**

`subscribe` is registered, phase-open, schema-routed with aliases, reachable
from a fixed seed-1 run, writes the state record, debits cash, charges owner
time and expires at the documented 365-day boundary. No finding at this stage.

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `info-economy.ts#subscribe`,
  `info-subscriptions.ts#createActiveSubscription`,
  `info-subscriptions.ts#hasActiveSubscription`,
  `info-subscriptions.ts#subscriptionDefinition`.
- `runtime-probed` — `probes/probe-subscription-loop.seed1.ts` (seed 1).

