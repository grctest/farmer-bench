# Stage 6 — Recovery (`manage_forage action=budget|status`, `setForageBudget`, `forageCoverDays`, `forageAlerts`, `topUpWinterReserve`, condition rebound)

**Stage verdict: Fully functional (source-verified).** The winter-feed budget is a real, bounded seam whose shortfall is purchased at Night into inventory, consumed into herd feed reserves by `topUpWinterReserve`, projected as cover days and raised as alerts, and validated by invariants. Feed/water top-ups then restore sufficiency and condition on the next tick (stage 3/5 mechanisms).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | `manage_forage` is one registration (`tools/registry-work-order-forage.ts:35-44`, order 24.85, domain `field_work`, phase M/A/E), description advertises "set winter head-day cover" and "read inventory and cover days". Actions `budget` (`:237-260`) and `status` (`:262-354`); exported schema includes `action` and `targetHeadDays` (verified with `exportToolSchemas()`). |
| Reachable | Pass | No livestock prerequisite on `manage_forage`; budget applies to all herds and validates `targetHeadDays` to a safe integer ≤ `MAX_FORAGE_BUDGET_HEAD_DAYS`. |
| Executed | Pass | `setForageBudget` (`forage.ts:1472-1527`) writes the seam; `advanceForageNight` (`:773-...`) calls `applyForageBudgetClosure` (`:692-770`) at Night; `status` calls `forageCoverDays` (`:1549-1558`) and `forageAlerts` (`:1682-1737`). |
| Effective | Pass | `applyForageBudgetClosure` posts an `inventory`/`cash` ledger pair and mints hay/silage lots once per year (keyed by `FORAGE_EMERGENCY_FEED_LOT_PREFIX + yearIndex`); `topUpWinterReserve` (`livestock-nutrition.ts:1046-1086`) consumes them into the herd reserve; `advanceHerdForTick` uses `winterTopUpKg` in sufficiency/growth. |
| Observable / recoverable | Pass | `budget` returns `coverDays` and full `budgetClosure`; `status` returns `coverDays`, `budget`, `budgetClosure`, `emergencyFeedLots` and `alerts` (including `forage:cover` high severity); `forageAlerts` feeds `buildObservation` (documented in `lat.md/crops.md#Forage enterprise`). |
| Settled / durable | Pass | `assertForageState` (`invariants-extra.ts:1652-...`) caps collections, validates lot↔inventory one-to-one, and rejects a negative budget (`:1737-1739`); emergency purchase is once-per-year and ledger-balanced; `finance.cashCents` re-derived from ledger. |
| Repeatable / economical | Pass | Re-setting a budget is idempotent in effect (same seam); `applyForageBudgetClosure` refuses a second same-year purchase via notice key; consumed stored feed is charged at book value, not minted. |

## Complete trace

- **Public tool / action and exact schema (source-verified).** `manage_forage { action:'budget', targetHeadDays:int, note?:string }` and `manage_forage { action:'status' }`; `action` accepts `action|verb` via `stringArgAny` (`registry-types.ts`). Other actions: `schedule`, `test`, `sell`. No hand-written schema; provider surface from `fallbackInputSchema` narrowed by `mutationToolArgKeys`, and `targetHeadDays` survives because its `head`/`day` words appear in the description.
- **Registration / availability predicate.** `forageToolEntries` spread into `TOOL_REGISTRY` (`registry.ts:156`); single registration, phase M/A/E, no domain prerequisite; duplicate-name assertion holds.
- **Handler.** `registry-work-order-forage.ts#manage_forage` switch (`budget` at `:237`, `status` at `:262`).
- **Engine mutation / derivation (source-verified).**
  - `setForageBudget` (`forage.ts:1472-1527`): floors `targetHeadDays`, rejects non-finite/negative/non-safe-integer/over-cap, writes `budget {targetHeadDays, note, setYearIndex, setDay}`, re-checks closure integer safety.
  - `forageBudgetClosure` (`:1610-1679`): demand from `dailyWinterStoredForageRationKgPerHead` per herd (`livestock-nutrition.ts`), usable hay/silage from inventory, `coverShortfallHeadDays`, `emergencyFeedKg`, cost at `NOMINAL_FEED_VALUE_CENTS_PER_KG`.
  - `applyForageBudgetClosure` (`:692-770`): once-per-year key, balanced `inventory`/`cash` posting, hay/silage lots.
  - `advanceForageNight` (`:773+`): cures windrows, spoils stored lots, resolves tests, applies closure, reconciles provenance quantity and inventory.
  - `topUpWinterReserve` (`livestock-nutrition.ts:1046-1086`): consumes hay/silage lots proportionally to the winter ration, returns `topUpKg`/`topUpCents`; called in `advanceHerdForTick` (`livestock-tick.ts:1355-1384`) and folded into `herdSufficiency` (`:1515`).
  - `forageCoverDays` (`:1549-1558`): `availableForageKg / Σ(head × dailyForageAllowanceKgPerHead)`, rounded to 0.1.
  - `forageAlerts` (`:1682-1737`): ready-to-bale, rain-on-windrow, combustion risk, and `forage:cover` high-severity shortfall.
  - `condition rebound`: `conditionDrift` (`livestock-reserves.ts:136-188`) returns +0.02/day when feed/water sufficiency are 1 and health >0.85; persisted through `updateLivestock` (`livestock.ts:303-314`).
- **Scheduler / Night caller.** `createStandardSystems` installs agronomy/systems that call `advanceForageNight` on the Night domain pass (documented in `lat.md/crops.md#Forage enterprise`); the Night herd tick consumes top-ups.
- **Persisted state / invariants.** `extendedSystems.forage.{fields,lots,tests,budget,sequences}`; `HerdState.feedReserveKg/ValueCents`; `InventoryLotState`; `assertForageState`, `assertLivestock`, `assertStateInvariants`.
- **Observation / alert.** `manage_forage status` response fields; `forageAlerts` into observation; `get_herd_status.reserves`/water; `reserveAlerts`.
- **Ledger / NAV settlement.** `postLedgerEntry` for the emergency purchase; consumed feed value posted by `finalizeHerdTick`; hay/silage lots counted in inventory NAV; no caller-supplied price.
- **Exact source symbols (source-verified).** `forageToolEntries`, `manage_forage`, `forage.ts#setForageBudget|#forageBudgetClosure|#applyForageBudgetClosure|#advanceForageNight|#forageCoverDays|#forageAlerts|#availableForageKg|#FORAGE_EMERGENCY_FEED_LOT_PREFIX`, `livestock-nutrition.ts#topUpWinterReserve|#dailyWinterStoredForageRationKgPerHead`, `livestock-tick.ts#advanceHerdForTick`, `invariants-extra.ts#assertForageState`.

## Notes / limitations

- `forageCoverDays` measures **home-grown** forage only; the budget closure uses both home-grown and ordinary inventory hay/silage. The two numbers are different by design and both are published (`coverDays` and `budgetClosure`) so an agent can distinguish them.
- The emergency purchase is keyed by year, not by target change: raising a budget later in the same year does not trigger a second purchase. This is a deliberate once-per-year guard, not a defect for a 365-day horizon.
- No runtime probe: the budget→stock→reserve→condition chain was verified by call-site tracing and schema introspection only.
