# Findings and fixes

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

Re-derived source-first from the current tree on 2026-12-28. Every finding
below is **source-verified**. No `runtime-probed` claim is made.

## Severity table

| Id | Severity | Status | Finding |
|---|---|---|---|
| F-01 | Critical | open | `manage_forage action=status` throws `RangeError` → `HARNESS_ERROR` on days 360–365 |
| F-02 | Medium | open | Default `mow_forage` on a partial-pasture field silently completes and mints no windrow |
| F-03 | Medium | open | `manage_forage` action/operation tokens are undiscoverable from the tool surface |
| F-09 | Medium | open | `sell_forage` requires `product` (not `crop`) but neither the description nor an error hint says so |
| F-04 | Low | open | `budget` is typed as a number in the schema but read as the `note` string |
| F-05 | Low | open | `manage_forage status` omits `cutWindow` when there is no active windrow |
| F-06 | Low | open | `forageCoverDays` excludes emergency-feed and pasture-cut hay that `budgetClosure` counts |
| F-07 | Low | open | Forage lab fee is posted to the `crop_protection` account |
| F-08 | Low | open | `mow_forage` ignores the crop harvest calendar/stage; docs overstate the wet-baling gate |

Prior-note reconciliation (source-verified):

- **F23-01 — fixed.** `src/farmbench/tools/registry/markets.ts` `sell_forage`
  prefers `lot.storageQuality.cropId` as the settlement crop and echoes a
  conflicting caller `cropId`/`crop` via `ignoredForageCrop` / `ignoredArgs`.
- **F23-A — fixed.** `src/farmbench/engine/forage.ts#advanceForageNight` now
  posts a `losses`/`inventory` ledger entry for Night spoilage (`lossCents =
  round(lossKg × lot.valueCentsPerKg)`) in the same branch that calls
  `consumeInventoryQuantity`. The implementation note describing it as still
  open is stale relative to this tree.
- `src/farmbench/engine/lender.ts#warehouseReceiptKey` /
  `#recordWarehouseReceipt` and
  `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` exist
  and are reachable, but neither is used by the forage path.

---

## F-01 — Critical — `manage_forage action=status` harness error on days 360–365

**Where:** `src/farmbench/tools/registry-work-order-forage.ts`, `forageToolEntries`
(`manage_forage` handler, `case 'status'`).

**Reality:** The handler builds the 7-day curing forecast as

```ts
const forecast = [0, 1, 2, 3, 4, 5, 6].map((offset) =>
  dailyWeather(seed, state.clock.day + offset),
);
```

`src/farmbench/engine/weather.ts#dailyWeather` throws
`RangeError('day must be between 1 and 365')` when `day > 365`. On days
360–365 (any offset pushing the day past 365) this throws inside the handler;
`src/farmbench/runner/dispatcher.ts#invokeToolCore` catches it, classifies it
as `HARNESS_ERROR`, and records a harness error in `session.harnessErrors`.
`src/farmbench/engine/observe.ts#buildObservation` already wraps the same
forecast (`((clock.day - 1 + offset) % 365) + 1`) — the forage status path was
not given the same guard.

**Fix (exact):** In `registry-work-order-forage.ts` `case 'status'`, replace
the forecast mapping with
`dailyWeather(seed, ((state.clock.day - 1 + offset) % 365) + 1)` (or extract
the observation wrapper into a shared helper such as
`src/farmbench/engine/weather.ts#forecastDaysFrom` and call it from both
`observe.ts` and this handler). Add an assertion that `status` reports the
same wrapped `cutWindow`/`daysToBaleWindow` on day 360 as the observation
block.

**Regression — positive:** a fixed-seed dispatcher call
`manage_forage {action:'status'}` on day 363 (M/A/E) with an active curing
windrow returns `OK` and a 7-day `cutWindow`, with no harness error recorded.
**Regression — negative:** the same call on day 359 does not previously crash
(guard against an off-by-one wrap) and a call with an out-of-range explicit
day never reaches the handler.

---

## F-02 — Medium — Default pasture `mow_forage` silently completes without a windrow

**Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
(`case 'schedule'`, `operation === 'mow_forage'`) and
`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` →
`src/farmbench/tools/registry-work-order-zones.ts#acresForZoneCreate`
(`numericFallback(input['acres'], field.acres)`); completion branch
`src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (`return cut.ok
? cut.state : state`).

**Reality:** For a pasture-only field (`cropStand === undefined`,
`pastureAcres < field.acres`), the handler computes `acres = pastureAcres ?? 0`
and validates that with `forageCutBlockReason`, but then passes the untouched
`orderInput = input` to `createOperationWorkOrder`. The order therefore
defaults to `field.acres`. When the order completes, `beginForageCut` calls
`forageCutBlockReason` again and returns `CAPACITY_EXCEEDED`; the completion
returns the state unchanged, emits **no** notice, and the scheduler still marks
the order complete (fuel/wear posted). The agent sees a completed work order
and no windrow.

**Fix (exact):** In the `mow_forage` branch, after computing the validated
`acres`, build `orderInput = { ...input, acres }` before
`createOperationWorkOrder` (so the order, the precondition check and the
completion use one acreage). As defence in depth, in
`applyForageWorkOrderCompletion`/`beginForageCut` failure return, also emit a
structured notice naming the blocking code and `enablingTool: 'manage_forage'`
so a completion can never silently no-op. Also consider capping the default
`mow_forage` acreage to `pastureAcres` inside `createOperationWorkOrder` when
`operation === 'mow_forage'` and `field.cropStand === undefined` and no
explicit `acres` was supplied.

**Regression — positive:** a test fixture with `field.acres = 40`,
`pastureAcres = 10`, no crop stand, `forageKgHa > 0`; schedule
`manage_forage {action:'schedule', operation:'mow_forage', fieldId}` without
`acres`, activate, run the order to completion → a `curing` windrow exists with
`cutAcres = 10`.
**Regression — negative:** passing `acres: 20` (> pastureAcres) is refused
`CAPACITY_EXCEEDED` at booking and no order is created; a planted 40-acre
stand with no `acres` still defaults to 40 and completes normally.

---

## F-03 — Medium — `manage_forage` action/operation tokens are not advertised

**Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
(description, `inputSchema.action` / `inputSchema.operation`, and the
`default`/invalid-operation reply) and
`src/farmbench/tools/registry-types.ts` schema generation.

**Reality:** The description says "schedule a mow/rake/bale work order" and
"test... set winter head-day cover... read inventory", but never publishes the
literal tokens the handler requires: `action ∈ {schedule, test, budget, status}`
and `operation ∈ {mow_forage, rake_forage, bale_forage}`. Both schema
properties are plain `{type:'string'}` with no enum. The invalid handlers reply
`{state, code:'VALIDATION_ERROR', data:{action}}` /
`{...data:{operation}}` with no `validActions`/`validOperations`. An LLM agent
must guess `mow_forage` vs `mow`, with no corrective listing; the status read
also does not publish the tokens.

**Fix (exact):** Add `enum: ['schedule','test','budget','status']` to the
`action` property and `enum: FORAGE_OPERATIONS` to the `operation` property in
the `inputSchema` extras (or add them to `TOOL_ARG_KEYS_BY_NAME` /
`toolArgSchema` overrides). Include `validActions` (and, when applicable,
`validOperations`) in the two `VALIDATION_ERROR` replies, and name the tokens
in the description. Add `validActions` to the refusal `data`.

**Regression — positive:** schema parity/description test asserts the `action`
and `operation` enums match the handler's accepted values and that an invalid
action reply lists `validActions`.
**Regression — negative:** an unknown action still returns `VALIDATION_ERROR`
(non-destructive) and now names the valid actions.

---

## F-09 — Medium — `sell_forage` product/crop argument trap

**Where:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
(`sell_forage` handler, top of `invoke`) and its generated input schema.

**Reality:** The tool description says "Sell a baled hay or silage inventory
lot" without naming the required `product` argument. Its generated schema
includes the common `crop` key (used by `sell_spot` and other outlets to name
the commodity), but the handler reads only
`product = stringArgAny(input, 'product', 'productId')` and returns
`VALIDATION_ERROR` when `product` is absent. A natural call
`{crop:'hay', quantityKg: 100}` is rejected with `{product: undefined}`; the
handler comment states `crop` is caller provenance, not a product alias.

**Fix (exact):** Either (a) accept `crop` as a fallback for `product` only when
it is `hay`/`silage` (and echo `ignoredArgs` when the lot's `productId`
differs — the provenance conflict guard already exists), or (b) if the design
intends `crop` to stay provenance-only, make the schema/description honest:
document `product` as required `hay|silage`, exclude `crop` from the
`sell_forage` schema (or rename it to `provenanceCrop`), and include
`required: ['product','quantityKg']` with an enum. In the rejection include
`acceptedProducts: ['hay','silage']` and name `product`.

**Regression — positive:** `sell_forage {product:'hay', lotId, quantityKg}`
sells at the catalog/RFV price; if `crop` is accepted as a fallback,
`{crop:'hay', ...}` resolves to product `hay` and echoes the provenance crop
when it conflicts.
**Regression — negative:** `{product:'corn', ...}` is still rejected, and a
caller passing `{crop:'alfalfa', product:'hay'}` never prices or relabels the
lot as alfalfa when the lot's persisted crop differs.

---

## F-04 — Low — `budget` schema/handler mismatch

**Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
(`inputSchema` extras `budget: {type:'number', minimum:0}` and
`case 'budget'` reading `const note = stringArgAny(input, 'note', 'budget')`).

**Reality:** The schema advertises `budget` as a number, but the handler treats
it as the note string. `{action:'budget', budget: 2000}` passes validation,
sets `targetHeadDays: 0` (via the `numberArg(...,'targetHeadDays',0)` default)
and silently sets an empty note.

**Fix (exact):** Make `budget` a number alias for `targetHeadDays`
(`const targetHeadDays = numberArg(input, 'targetHeadDays', numberArg(input, 'budget', 0))`)
and keep `note` as the only note key; or type `budget` as a string. Remove the
duplicate meaning from the schema extras.

**Regression — positive:** `{action:'budget', budget: 300}` persists
`targetHeadDays: 300` (or is rejected with a typed message if the alias is
dropped).
**Regression — negative:** `{action:'budget', targetHeadDays: -1}` is refused
`VALIDATION_ERROR` and does not overwrite an existing budget.

---

## F-05 — Low — `cutWindow` withheld when no windrow exists

**Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
(`case 'status'`): `const cutWindow = activeFields.length > 0 ?
forageCutWindow(forecast) : undefined;`.

**Reality:** The cut window answers "are the next three days dry enough to
mow?" — precisely the question asked when there is no windrow yet. It is
omitted whenever no windrow is active (the common case before the first cut).
The observation `forage.cutWindow` is unconditional, so the two reads disagree.

**Fix (exact):** Always compute `cutWindow = forageCutWindow(forecast)` (and
publish `enablingTool: manage_forage`, `operation: mow_forage`); optionally
gate it only on whether the farm has any field capable of a forage cut.

**Regression — positive:** a fresh standard farm with no forage seam returns
`status.cutWindow` matching the observation block.
**Regression — negative:** with an active windrow the same object is still
present and unchanged in shape.

---

## F-06 — Low — `coverDays` excludes emergency-feed and pasture-cut hay

**Where:** `src/farmbench/engine/forage.ts#availableForageKg` /
`#forageCoverDays` vs `#availableStoredForageKg` (used by
`#forageBudgetClosure`).

**Reality:** `availableForageKg` counts only seam provenance lots
(`forage.lots[].inventoryLotId` held quantity). Emergency-feed lots
(`FORAGE-EMERGENCY-FEED-*`) and hay/silage minted by
`src/farmbench/tools/registry/field-work.ts` (`manage_pasture action=cut`,
`L-PASTURE-*`) are ordinary inventory lots and are excluded from
`forageCoverDays`, while `forageBudgetClosure` counts all hay/silage inventory.
After a Night emergency purchase, `status.coverDays` can read 0 while
`budgetClosure.coverHeadDays` is at target.

**Fix (exact):** Decide one audience: either add an `allInventoryCoverDays` (or
`budgetCoverDays`) to the status payload computed from
`availableStoredForageKg('hay') + availableStoredForageKg('silage')` and keep
the provenance-based `coverDays` explicitly labelled "home-grown", or have
`forageCoverDays` count all usable hay/silage inventory. In either case add a
`basis` string to the readout.

**Regression — positive:** after `applyForageBudgetClosure` buys emergency
hay, the budget-facing cover readout reaches the target and is labelled.
**Regression — negative:** `availableKg` (provenance) still excludes the
emergency lot so the two numbers cannot be confused without their labels.

---

## F-07 — Low — Forage lab fee posted to `crop_protection`

**Where:** `src/farmbench/engine/forage.ts#testForageLot` (`pay(state, clock,
FORAGE_TEST_COST_CENTS, ..., 'crop_protection')`).

**Reality:** A lab analysis is booked as crop protection expense; the ledger
readout attributes forage testing to sprays. No dedicated lab/testing account
is used, and the `crop_protection` balance is misleading for a hay-only farm.

**Fix (exact):** Post the fee to a dedicated `laboratory` / `testing` account
(if the chart of accounts has one) or to an existing analysis account, and
update the `postLedgerEntry` call in `testForageLot`; add the account to the
chart/invariants if needed. If no new account is acceptable, document that
`crop_protection` carries lab fees.

**Regression — positive:** `manage_forage action=test` posts
4,500 cents to the chosen account and leaves `crop_protection` unchanged.
**Regression — negative:** a retry on a depleted lot still refuses
`NOT_FOUND` before any posting.

---

## F-08 — Low — `mow_forage` ignores harvest calendar/stage; wet-baling doc drift

**Where:** `src/farmbench/engine/forage.ts#forageCutBlockReason` (no harvest
window/stage check) and `lat.md/crops.md` (forage paragraph: "wet baling above
the catalog severe-moisture gate risks a combustion loss of at most 20% in one
night").

**Reality:** `forageCutBlockReason` accepts any stand with
`gddAccrued > 0`, `plantingFitness > 0` and `cumulativeQuality > 0`; it does
not consult the crop's `harvest` calendar (`alfalfa` months 5,6,8,9) or the
`mature` stage. A stand can be mowed as a seedling or after dormancy. Separately,
`combustionRiskPct` is stamped above the **safe band** (18 %), while baling is
refused at/above the **severe** gate (22 %) — the doc wording is off by one
band.

**Fix (exact):** (1) Add an optional harvest-window/stage advisory (not a hard
block for hay) to `forageCutBlockReason` or to `projectForageWindrows`, and
publish a `harvestWindow` readout; (2) correct the sentence in `lat.md/crops.md`
to say combustion risk starts above the safe-storage band and baling is refused
above the severe gate. Add a regression test for the risk-band boundary.

**Regression — positive:** a `cureWindrowDay`/`baleForage` boundary fixture at
18.1 % moisture receives `combustionRiskPct > 0` and is bailable; at 22 %
`WET_BALING_COMBUSTION_RISK` is returned.
**Regression — negative:** a stand exactly at the safe ceiling receives
`combustionRiskPct = 0`; a mature stand outside the harvest month still gets
the advisory (if advisory chosen) but is not silently mispriced.

---

## Implementation status (2026-12-31)

All findings F-01..F-09 are implemented and verified by source inspection and
targeted regression tests. Runtime seed-1 profitability was still not probed
(no operator authorization), so the economic result remains unclaimed.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/tools/registry-work-order-forage.ts` (`case 'status'`); regression test `tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` | The current tree already routes both the status read and the observation through the bounded `forageForecastDays`/`forageForecastDay` wrapper; the new tests confirm `status` returns `OK` with no harness error on day 363 and day 359 and its `cutWindow` matches the observation. |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-forage.ts` (mow branch sets `orderInput = { ...input, acres }`); `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (`FORAGE_MOW_BLOCKED` notice) | `manage_forage schedule mow_forage` without `acres` on a 40-acre field with 10 pasture acres books a 10-acre order and mints a 10-acre windrow; explicit 20 acres is refused `CAPACITY_EXCEEDED`; a forced failed completion emits a structured notice instead of a silent no-op. |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-forage.ts` (`FORAGE_ACTIONS`, schema enums, description, `VALIDATION_ERROR` replies); `src/farmbench/runner/tool-validation.ts` (`allowedValues`); `src/farmbench/runner/dispatcher.ts` (`validActions`/`validOperations`) | Schema asserts exact action and operation enums; description names the tokens; invalid action reply lists `validActions`; direct invalid operation reply lists `validOperations`. |
| F-04 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-forage.ts` (`case 'budget'`) | `{action:'budget', budget:300}` persists `targetHeadDays: 300`; `targetHeadDays:-1` is rejected without overwriting an existing budget. |
| F-05 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-forage.ts` (`case 'status'`) | A fresh standard farm with no forage seam now returns `status.cutWindow` matching the observation; an active windrow keeps the same shape. |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/forage.ts#forageInventoryCoverDays`, `#applyForageBudgetClosure`; `src/farmbench/tools/registry-work-order-forage.ts` status readout | After an emergency feed purchase, `inventoryCoverDays` rises while the provenance `coverDays` stays 0, with explicit `coverDaysBasis` / `inventoryCoverDaysBasis` labels. Also fixed the in-scope duplicate-ID invariant (`FORAGE-EMERGENCY-FEED-<year>` hay lot id collided with the purchase notice id) by minting `...-HAY`. |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/forage.ts#testForageLot`; `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` | Added a `laboratory` expense account; `manage_forage action=test` debits `laboratory` 4,500 cents and leaves `crop_protection` unchanged. |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/forage.ts#forageHarvestAdvisory`, `#forageCuttableStands`; `src/farmbench/tools/registry-work-order-forage.ts` (schedule/status); `lat.md/crops.md` | A mature alfalfa stand in March gets a non-blocking `harvestWindow` advisory naming the missing harvest months, and a May stand is in-window. Bale boundary tests confirm 18.1% yields `combustionRiskPct > 0`, 18% is risk-free, and 22% is refused `WET_BALING_COMBUSTION_RISK`. |
| F-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets.ts` (`sell_forage` handler/description) | `{crop:'hay'}` resolves as the `hay` product; a conflicting `crop:'alfalfa'` with `product:'hay'` is echoed as an ignored arg and does not relabel the provenance; `{product:'corn'}` and `{crop:'corn'}` reject with `acceptedProducts:['hay','silage','alfalfa']`. |

### Intentional behavior changes

- `manage_forage` now advertises and validates its action/operation enums; a
  caller sending an invalid token receives `VALIDATION_ERROR` with the allowed
  values instead of reaching the handler and getting a bare token.
- `manage_forage action=budget` treats the numeric `budget` key as an alias for
  `targetHeadDays` (it previously passed validation but was silently read as a
  note string).
- Forage lab tests now post to `laboratory` instead of `crop_protection`.
- `manage_forage status` always publishes `cutWindow` and the two labelled
  cover-day bases.
- `sell_forage` accepts `crop` as a product fallback only when it is `hay`,
  `silage` or `alfalfa`; the product contract and `acceptedProducts` are now
  explicit.
- An emergency-feed hay lot id is suffixed `-HAY` so it cannot collide with the
  once-per-year purchase notice id.

### Verification commands (2026-12-31)

- `bun test tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` — 19 pass, 0 fail.
- `bun test tests/unit/engine/forage.test.ts tests/unit/engine/forage-weather-environmental.test.ts` — 23 pass, 0 fail.
- `bun test tests/unit/tools/forage-sale.test.ts` — 1 pass, 0 fail.
- `bunx biome check <touched files>` — 0 errors (only pre-existing warnings).
- `bunx lat check` — same 266 pre-existing repository diagnostics; no new
  diagnostic from the edited `lat.md/crops.md` links.
