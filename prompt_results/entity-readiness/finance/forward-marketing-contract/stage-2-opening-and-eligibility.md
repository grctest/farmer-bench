# Stage 2 — Opening and eligibility

**Stage verdict: Partially functional.** The opener is engine-priced, validates terms/capacity/moisture/blacklist, charges the min-price fee once and records a unique id and dates; rejections post nothing. However, the capacity gate is caller-forged (FWD-2026-02) and the id scheme is count-based (FWD-2026-09).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| One `sign_marketing_contract` entry, phase M/A/E, domain markets | `tools/registry/markets.ts:434-676` | source-verified | present |
| Provider schema admits every handler argument/alias | `tools/input-schema-fallbacks.json#sign_marketing_contract`, `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, `#MARKETING_CONTRACT_HANDLER_ARG_KEYS` | source-verified | present |
| Crop, buyer channel, unit and base price are catalog-derived | `markets.ts#sign_marketing_contract` (`context.catalog.crops`, `context.catalog.markets.channels`, `crop.base_price`) | source-verified | present |
| Contract price is engine-derived; caller base price cannot stand in | `marketing-contracts.ts#signForwardContract:533-548,560-621` (`NO_MARKET_QUOTE`, clamp via `FORWARD_TERM_BANDS`) | source-verified | present |
| Capacity gate is published/state-derived | `markets.ts:589` reads caller `capacityBu`; catalog has `daily_capacity_units` but it is unused here | source-verified | **fails** → FWD-2026-02 |
| Rejected opening posts nothing | all rejections precede the single ledger post at `marketing-contracts.ts:638-654` | source-verified | present |
| Unique id and dates recorded | `marketing-contracts.ts:657-698` | source-verified | present but count-based → FWD-2026-09 |
| Blacklist, moisture and deferred-payment term gates | `marketing-contracts.ts:447-532,486-498,472-484` | source-verified | present |

## Complete trace

- **Public tool / action / schema.** `sign_marketing_contract`, order 37, domain `markets`, action `sign_contract`, phase `'M/A/E'`. Generated schema from `input-schema-fallbacks.json` lists `type`, `crop`/`crop_id`, `buyer`, `qty`/`quantity`, `deliveryDay`/`delivery_day`, `deliverySlot`/`delivery_slot`, `basis`/`basisCentsPerUnit`, `floor`/`floorPriceCentsPerUnit`, `capacity`/`capacityBu`, `maxMoisture`/`maxMoisturePct`, `paymentDay`/`payment_day`, `signalRef` (added by `MARKETING_CONTRACT_HANDLER_ARG_KEYS:262`). All handler reads are admitted.
- **Registration / availability.** Single registration via `marketsToolEntries` (`registry.ts:170`); `TOOL_BY_NAME` uniqueness assertion; `availableToolsForState` phase filter M/A/E, no `prerequisite`/`available` predicate, so an opening-state agent can call it in any of the three daytime phases.
- **Dispatcher boundary.** `validateToolArgs` uses the generated/domain schema; `normalizeToolArgKeys` mirrors snake_case aliases; `invokeToolCore` invokes the handler. `dry_run` is admitted for the `markets` domain (`tool-domains.md#Dry run`), so an agent can preview before committing.
- **Handler.** `markets.ts#sign_marketing_contract` resolves the crop from the catalog (rejects crops with no `base_price`), resolves a buyer channel that offers the crop (rejects otherwise), resolves optional basis advice via `adviceBasisLockDecision`, then calls `signForwardContract` with catalog `basePriceCentsPerUnit`, `unit = crop.base_price.unit`, and caller quantity/dates. Caller `price`/`priceCents` are never forwarded; non-applicable `floor`/`basis` keys are echoed in `ignoredArgs` (lines 635-657).
- **Engine mutation.** `marketing-contracts.ts#signForwardContract` validates positive finite quantity, positive safe-integer base price, delivery day 1..365, delivery slot ordering, deferred-payment day ordering, positive capacity, moisture 0..100, buyer blacklist, and a positive engine spot quote. It clamps the min-price floor to `FORWARD_TERM_BANDS.floorBandBps` and basis to `basisMaxAbsCentsPerBu`; for min-price it posts one balanced `marketing`/`cash` fee entry and checks `cashCents >= feeCents` first. It then appends a contract with status `open`, `deliveredQuantity: 0`, `settlementCents: null`, delivery/payment year+day, and returns `ignoredArgs` for clamped terms.
- **Scheduler / Night caller.** No work order is created at signing; the position is advanced by `market-system.ts#createMarketSystem → settleDueForwardContracts` at later phases/days.
- **Persisted state / invariants.** `state.market.contracts`; `state/invariants.ts:1752-1854` enforces uniqueness, field bounds and status consistency, including `open` ⇒ zero delivered/shortfall/settlement/receivable.
- **Observation / alert.** `get_contract_terms` returns the new row; `namedDeadlines` emits `contract_delivery` with `enablingTool: 'schedule_delivery'`; `get_upcoming_obligations` adds the current-year `contract_delivery` deadline with `get_contract_terms`.
- **Ledger / NAV settlement.** Only min-price signing posts cash (fee). Deferred-pay signing sets `receivableCents: 0` and no receivable is booked until delivery. `computeNav` includes cash and `receivables` at par.
- **Economics.** Price is `forwardOfferPriceCents(spot)` for `forward`, `spot` for `hta`/`basis`, clamped floor for `min_price`; no caller-supplied rate, premium or price reaches state.

## Findings

- FWD-2026-02 (High): caller-supplied `capacityBu` makes the capacity gate forgeable.
- FWD-2026-09 (Low): `FWD-<year>-<day>-<contracts.length+1>` is unique only while contracts are never pruned.

## Resolved since prior audit

- No prior finding in this stage was resolved by a code change; the earlier "rejected opening posts nothing" and "unique ids" claims remain source-verified as described above.
