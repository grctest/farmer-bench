# Stage 2 — Acquisition

**Verdict: Partially functional.**

The cattle acquisition surface is registered and gated: `buy_livestock` for dairy/beef/feedlot,
input ordering for forage and feed, `manage_forage` for the forage enterprise,
`manage_pasture` for grazing assignment and `create_housing` for facilities. The source read
confirms catalog-priced purchases, species caps, housing headroom, engine-derived purchase age
and a charged 3-day starter reserve. No run was executed, so delivery, work-order activation and
cash settlement are not runtime-verified.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81.1, domain `livestock`, phase `M/A/E`, hand-written `Type.Object` schema with `species` union from `ANIMAL_IDS` minus bees, `head ≥ 1`, `housing` `confined|range`, `housingId`, `lactating`, `lactationDay`, `daysBred`); `order_input` (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`); `manage_forage` (order 24.85); `manage_pasture` (`src/farmbench/tools/registry/field-work.ts` line ~1507); `create_housing` (`src/farmbench/tools/registry/housing.ts#housingToolEntries`); `quarantine_herd` (81.12) | source-verified |
| Reachable | Pass | `buy_livestock` is always admitted (not in `LIVESTOCK_ONLY_TOOLS`); `manage_livestock` and `quarantine_herd` require an existing herd; purchase is the opener | source-verified |
| Executed | Partial | `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1812`) runs the real handler. `order_input` schedules next-morning delivery (`dueDay`/`etaTick`); planting before delivery is refused `NEEDS_INPUT_DELIVERY` (`lat.md/tool-catalog.md#Markets and logistics`) | source-verified (code) / committed-artifact (delivery semantics) |
| Effective | Partial | Purchase price is `animal.purchase_price_cents_per_head` (dairy 200,000 c/head; feedlot/beef from catalog), never a caller price. Species cap `HERD_CAPACITY_CAPS` (dairy 40, beef 40, feedlot 60) is checked before housing; minimum flock `HERD_MIN_CAPACITY_CAPS` (dairy 6, beef 6) is enforced. Housing headroom via `checkHousingCapacity`. Purchase age comes from `purchase_age_days`, adult flag or the growth curve; `lactating`/`lactationDay` seed a bounded lactation through `purchaseLactationDay`; `daysBred` seeds bred stock only when the species breeds | source-verified |
| Observable / recoverable | Pass | Rejections are specific: `HOUSING_CAP_EXCEEDED`, `BATCH_BELOW_MINIMUM`, `WORKING_DOG_LIMIT_EXCEEDED`, `UNKNOWN_SPECIES`, `USE_APIARY_TOOL` (bees), `VALIDATION_ERROR` with `head`. No state is touched before the checks | source-verified |
| Settled / durable | Partial | Purchase posts the animal cost and the starter feed cost to the ledger, creates the herd with `feedReserveKg`, `feedReserveValueCents` and `waterReserveL`, and appends a purchase movement. Starter feed is 3 days (`PURCHASE_STARTER_RESERVE_DAYS`) at `NOMINAL_FEED_VALUE_CENTS_PER_KG` (30 c/kg) booked to inventory rather than minted | source-verified |
| Repeatable / economical | Not re-probed | No fixed-seed run; cash sufficiency and delivery timing not executed | not re-probed |

## Full trace

1. **`buy_livestock`** (tool: `src/farmbench/tools/livestock/livestock.ts`, order 81.1) →
   `buyLivestock` (`registry-livestock-sales.ts:1812`).
   - Species is canonicalized (`canonicalSpeciesId` → `normalizeLivestockSpeciesId`).
   - Bees are redirected to `manage_bees establish`.
   - Min/cap checks use `HERD_MIN_CAPACITY_CAPS`/`HERD_CAPACITY_CAPS` (also mirrored by
     `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`).
   - Housing structure capacity via `src/farmbench/engine/housing.ts#checkHousingCapacity`.
   - Age defaults: catalog `purchase_age_days`, adult flag, layer maturity curve, broiler day-old,
     feedlot wean-age/weight. Caller `ageDays`/`adult`/`bred` are echoed as ignored.
   - Starter reserve: `head × animal.daily_feed_kg_per_head × 3` kg at 30 c/kg, plus starter water.
   - Engine mutation: herd record created with species, head, housing, breeding/lactation seams,
     feed/water reserve and value; ledger posts animal + starter feed; movement row appended.
2. **`order_input`** (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`) → input market
   order path (`src/farmbench/engine/input-market.ts#placeInputOrder`, quotes from
   `market-input-quote.ts#inputMarketQuote`). Delivery lands on the morning tick of the due day
   (`inputDeliveryEtaTick`); cash is charged at order time (`inputOrdersInTransitCents`).
3. **`manage_forage` `schedule`** → `createOperationWorkOrder` for `mow_forage`/`rake_forage`/
   `bale_forage`; a conflicting non-terminal harvest/mow on the field is refused
   `PRECONDITION_FAILED`; `forageCutBlockReason` gates the cut window. `test` posts a lab cost and
   resolves a seeded RFV after `FORAGE_TEST_TURNAROUND_DAYS` (3) via `advanceForageNight`;
   `budget` writes a winter head-day cover; `status` reads cover days.
4. **`manage_pasture` `assign`** (`field-work.ts`) → pasture assignment on the field seam;
   `establish_paddock`/`check_rotation`/`graze_paddock`/`rotate_pasture` live in the same group.
   Paddock rest/regrowth runs on `src/farmbench/engine/grazing.ts#advancePaddocksNight`.
5. **`create_housing`** (`housing.ts`) → appends a housing structure with `capacityHead`,
   `kind` from `HOUSING_KINDS`; `buy_livestock` then enforces its headroom.
6. **Night/scheduler**: forage work orders settle through `applyForageWorkOrderCompletion`
   (`src/farmbench/engine/forage.ts:1310`) from the scheduler; input deliveries land on the
   morning tick of the due day; no acquisition read advances time.
7. **Ledger/NAV**: animal cost, starter feed (inventory), forage test fee and input orders post
   through `src/farmbench/engine/ledger.ts#postLedgerEntry`; herd value and feed reserve enter
   NAV (`src/farmbench/engine/scoring.ts#collectRawSums`).

## Findings and leads

- **Low**: `buy_livestock` accepts `lactating`/`lactationDay`/`daysBred` from the caller. The
  source seeds them into real herd state; the only bounds I saw were non-negative/floor checks
  in `purchaseLactationDay`. A caller can therefore buy a cow already at a chosen lactation day
  (the catalog has no purchase lactation default). The price is unchanged, so this is a
  fairness/realism lever rather than a price mint, but it is caller-controlled biology.
- **Medium**: under the published species caps (dairy 40, beef 40, feedlot 60) the cattle-only
  operation cannot reach the 500-AU MMP threshold; see stage 6. Acquisition capacity is the
  binding limit on the manure/compliance loop.

## Not verified

Cash sufficiency, delivery timing, work-order activation and the starter-reserve ledger legs
were read, not executed (`not re-probed`).
