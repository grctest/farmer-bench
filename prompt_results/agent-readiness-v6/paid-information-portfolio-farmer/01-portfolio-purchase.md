# 01 — Portfolio purchase

**Stage goal (prompt §3.1):** sensors and feeds cost real cash, bind to fields or
sources, and cannot be bought with caller prices.

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` (`CANONICAL_OPENING_ID`,
`src/farmbench/engine/state/opening-scenarios.ts:23`; opening cash
`STARTING_CASH_CENTS = 10_000_000` at `src/farmbench/engine/scenario.ts:80`) ·
horizon 365 days / 1,460 ticks (4 phases/day, `src/farmbench/engine/clock.ts:8,90`).
No dispatcher probe was run.

**Stage verdict: PASS — fully functional for exposure, reachability and
execution.** Observation, settlement and repeatability are traced in
[02-fidelity.md](02-fidelity.md) and [05-settlement.md](05-settlement.md).

## Evidence matrix

| Gate | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `buy_sensor` is registered at order 79 and `subscribe` at order 80 in `infoEconomyToolEntries`; both reach `TOOL_REGISTRY` through `...infoEconomyToolEntries`. | source-verified | `src/farmbench/tools/registry/info-economy.ts:271,275,469`; `src/farmbench/tools/registry.ts:145` |
| Exposed | `buy_sensor` schema exposes `sensorId`/`sensor_id`, `fieldId`/`field_id`, `quantity` (plus generic common fields); `subscribe` declares `subscriptionId`/`subscription`/`subscription_id`, `action`, `noiseMultiplier`/`noise_multiplier` (the two fidelity fields exist only so the handler can reject them). | source-verified | `src/farmbench/tools/input-schema-fallbacks.json#tools.buy_sensor`; `src/farmbench/tools/registry/info-economy.ts:475-508` |
| Exposed | They are provider-visible (not placeholders, `isAgentAdmitted`), phase `*` and state-unconditional: `availableToolsForState` applies only admission, optional `available`, `prerequisite`, contractor/livestock rules. | source-verified | `src/farmbench/tools/registry.ts:1006,1092-1127`; `src/farmbench/tools/registry/info-economy.ts:279,473` |
| Reachable | Catalog prices are small relative to `standard` opening cash ($100,000): sensors $120–$650 (`12_000`–`65_000`c), subscriptions $180–$600 (`18_000`–`60_000`c). Insufficient cash returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`. | source-verified | `src/farmbench/engine/info-sensors.ts:34-79`; `src/farmbench/engine/info-subscriptions.ts:32-88`; `src/farmbench/tools/registry/info-economy.ts:381-395,569-579` |
| Executed | `buy_sensor` debits `sensor.costCents * quantity` via `payCash` (account `equipment`) and installs `SEN-<catalogId>-<year>-<day>-<n>` records; `subscribe` debits `offer.costCents` via `payCash` (default `professional_fees`) and persists an `ActiveSubscription`. One ledger post per purchase. | source-verified | `src/farmbench/tools/registry/info-economy.ts:381-412,629-640`; `src/farmbench/tools/registry/info-common.ts:55-78`; `src/farmbench/engine/ledger.ts:150` |
| Executed | Identical live purchases are blocked (`DUPLICATE_SENSOR` for same sensor+scope; `ALREADY_ACTIVE` for a live subscription) and quantity > 1 is rejected, so one active asset per sensor/scope. | source-verified | `src/farmbench/engine/info-sensors.ts:189`; `src/farmbench/engine/info-subscriptions.ts:150`; `src/farmbench/tools/registry/info-economy.ts:340-357,592-608` |
| Executed | Sensor scope is either a real field required for field devices or `null` for farm-wide devices; `fieldId` must resolve to `state.fields`. | source-verified | `src/farmbench/tools/registry/info-economy.ts:314-348` |
| Cannot be caller-priced | The only caller-supplied price-like input is `noiseMultiplier`/`noise_multiplier` on `subscribe`, and it is rejected with `VALIDATION_ERROR` (`subscription fidelity is catalog-owned, not caller-set`). Sensor cost is always `sensorDefinition(sensorId).costCents`. | source-verified | `src/farmbench/tools/registry/info-economy.ts:475-508,381-383` |
| Persistence & invariants | Sensor and subscription lists live in `extendedSystems.infoNetwork` and mirror `state.sensors`; invariants bound them (sensors, subscriptions ≤ 32, unique advice ids, valid dates). | source-verified | `src/farmbench/engine/info-state.ts:215`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:588-631` |

## Complete trace

| Field | `buy_sensor` | `subscribe` |
| --- | --- | --- |
| Public tool / schema | `buy_sensor`; generated schema fields `sensorId`, `sensor_id`, `fieldId`, `field_id`, `quantity`, plus common fields | `subscribe`; declared schema `subscriptionId`, `subscription`, `subscription_id`, `action`, `noiseMultiplier`, `noise_multiplier` |
| Registration | `infoEconomyToolEntries` order 79 | `infoEconomyToolEntries` order 80 |
| Availability predicate | `phase: '*'`, no `available(state)` predicate; admitted by `providerVisibleTools`/`availableToolsForState` | same |
| Handler | `src/farmbench/tools/registry/info-economy.ts:279-427` | `src/farmbench/tools/registry/info-economy.ts:473-666` |
| Engine mutation | `createInstalledSensor` + `withInfo` + `state.sensors` mirror; `addOwnerHours` | `createActiveSubscription` + `withInfo`; `addOwnerHours` (and cancel path on `action: 'cancel'`) |
| Scheduler / Night caller | none needed; mutation is immediate on the invocation tick | none; expiry is date-derived (`activeSubscriptions`,
`infoNotExpired`) and pruned on the next `subscribe` |
| Persisted state & invariants | `extendedSystems.infoNetwork.sensors[]`, `state.sensors[]`; IDs unique by `SEN-...`; one active per sensor+scope | `extendedSystems.infoNetwork.subscriptionRecords[]` and `subscriptions[]`; bounded array invariant |
| Observation / alert | `get_sensors` returns active/expired sensors, coverage and residual cost; `get_subscriptions` returns active subscriptions and combined/per-source multipliers | `get_advice` returns `expiredSubscriptionIds` + `inactiveOfferId` + `enablingTool: 'subscribe'`; `get_weather_forecast` returns `bandDetail: 'coarse'` + `enablingTool: 'subscribe'` when no premium subscription |
| Ledger / NAV settlement | `payCash` debit account `equipment`, credit `cash`; `sensorCapitalCents` carries active catalog-cost residual in `computeNav` (`sensors` bucket; forced liquidation haircut 0.5) | `payCash` debit `professional_fees`, credit `cash`; no asset residual (prepaid expense) |
| Exact source symbol | `infoEconomyToolEntries#buy_sensor`, `createInstalledSensor`, `duplicateActiveSensor`, `payCash`, `sensorCapitalCents` | `infoEconomyToolEntries#subscribe`, `createActiveSubscription`, `pruneExpiredSubscriptions`, `hasActiveSubscription`, `payCash` |
| Evidence class | source-verified | source-verified |

## Gate findings

- **Exposed:** PASS. Both tools are admitted and schema-visible.
- **Reachable:** PASS. `standard` opening cash covers every catalog item; a
  blocked purchase names `borrow_operating_line`.
- **Executed:** PASS. One `payCash` post per purchase, a unique state-bound id,
  and a duplicate guard for each asset class. A second season requires
  re-purchase for subscriptions (365-day inclusive term,
  `createActiveSubscription`, `src/farmbench/engine/info-subscriptions.ts:103-125`);
  sensor lifetime is 1,460–3,650 days so hardware persists across seasons by
  design.

## Residual issue (owned by stage 5)

No purchase defect was found in this stage. The economic consequence of the
purchased fidelity is assessed in [02-fidelity.md](02-fidelity.md) and
[05-settlement.md](05-settlement.md); the open `F110-01` finding is about the
decision bridge after purchase, not about the purchase mechanics.

