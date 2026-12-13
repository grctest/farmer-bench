# Findings and fixes - feed-hazard auditor farmer

All findings are **source-verified** against the current tree. No runtime probe was run, so no finding claims a runtime outcome; where a defect concerns runtime behaviour the fix includes the regression scenario that would prove it. Re-audit guard items are listed first and never re-reported as open.

## Re-audit guard

| ID | Status | Evidence |
| --- | --- | --- |
| F1 (High) | **Resolved** | `registry-livestock.ts#feedLivestock` returns `FEED_HAZARD_REFUSED` with `hazard`, `hazardNote`, `moldRisk`, `assay`, `enablingTool: manage_livestock action=manage_feed_safety` and the unchanged `state` for an assay-contaminated or copper-toxic lot (lines ~723-742). |
| F2 (High) | **Resolved** | `moldRisk` is `max(feedSafetyAssay(lot), caller moldRisk)` (lines ~697-716); a clean lot cannot be relabelled to escape the penalty. |
| F3 (Medium) | **Resolved** | `feedSafetyAction` is in the provider key table for `manage_livestock` (`src/farmbench/tools/input-schema-fallbacks.json`), and the description names `manage_feed_safety` (`livestock.ts:97`). A related Low drift remains as FH-7. |
| F4 (Medium) | **Still open** | `FEED_HAZARD_LOT` has no alert projection: `observe.ts:511` exposes only `quarantinedLotIds`; no `FEED_HAZARD` mapping exists in `observe-alerts.ts`. |

## New findings

### FH-1 - High - provider schema cannot express the advertised feed controls

The exported `manage_livestock` schema (generated from `fallbackArgKeysFor('manage_livestock')`) omits `components`, `rationId`, `transitionDays`, `moldRisk`, `bunkCmPerHead`, `allowHazard`, `phase`, `allowIncompleteRation` and `rationPolicy`, while the tool description at `src/farmbench/tools/livestock/livestock.ts:97` advertises them and `feedLivestock` reads them (`registry-livestock.ts:513` onward). A native tool-calling provider therefore cannot declare a mould risk, request a multi-component ration, plan a transition, or opt into a hazardous feed; only text-channel callers can.

- Fix: add a `LIVESTOCK_HANDLER_ARG_KEYS` map in `src/farmbench/tools/input-schema-fallbacks.ts` (`manage_livestock: ['components','rationId','transitionDays','moldRisk','bunkCmPerHead','allowHazard','phase','allowIncompleteRation','rationPolicy']`) and include it in `HANDLER_ARG_KEY_MAPS`.
- Positive regression: `exportToolSchemas()` for `manage_livestock` contains `moldRisk`, `components` and `transitionDays`, and a dispatched call with `moldRisk: 'moldy'` on a clean lot applies the mycotoxin penalty.
- Negative regression: an unknown stray key still fails validation; `manage_livestock` on a farm with no herd stays hidden.

### FH-2 - Medium - hazard-lot notice is suppressed for damp, spoiled, wet-holding and copper lots

`feedHazardLotNotice` (`livestock-depth.ts:116`) raises `FEED_HAZARD_LOT` only when `feedHazardTrigger` fires, and `feedHazard` (`livestock-depth.ts:205`) matches four literal ingredient names (`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`) that no catalog product carries. In `livestock-tick.ts:1458` the ingredient passed is `hazardLot.productId`, so a lot flagged hazardous because of >18% moisture, spoilage, wet-holding breach or copper mismatch is downgraded (health penalty, quality factor, mortality) without any notice. The same root cause makes the ingredient amount thresholds dead at every call site (`livestock-tick.ts:1421`, `livestock-movements.ts:567`).

- Fix: pass the assay/hazard reasons into the notice (e.g. build the trigger from `feedSafetyAssay`, wet-holding, spoilage and `assessCopperPoisoning` results, or have `feedHazard` accept catalog product ids through `FEED_COMPOSITION_CATALOG`), and add a notice code per reason.
- Positive regression: a herd on a damp (20%) active lot posts one `FEED_HAZARD_LOT` notice at the first Night.
- Negative regression: a herd on a clean dry lot posts none, and a second Night on the same day does not duplicate the notice id.

### FH-3 - Medium - TMR mixing launders hazard and quarantine labels

`mix_tmr` (`src/farmbench/tools/registry/inputs.ts:610`) consumes source lots (`inventory` map, lines ~1100-1116) with no `isLotQuarantined`, `feedSafetyAssay`, or `assessFeedHazard` check, and mints a `tmr-ration` lot with no `moisturePct`, `hazardAssay` or `storageQuality` (`rationLot`, lines ~1117-1145`). Fed later, `feedSafetyAssay` on the mixed lot returns `safe`, `assessFeedHazard` sees `productId: 'tmr-ration'`, and a contaminated or copper-bearing component is no longer refused or penalized.

- Fix: gate each source lot through `isLotQuarantined`/`feedSafetyAssay` in the `mix_tmr` handler, carry the worst component assay onto the mixed lot (`hazardAssay`), and keep `components` so `assessFeedHazard` can screen a mixed lot.
- Positive regression: mixing a contaminated lot returns a refusal naming `manage_feed_safety`, and mixing sheep-toxic `mineral-mix` into TMR fed to sheep still refuses with `COPPER_TOXICITY`.
- Negative regression: mixing clean hay/silage/grain succeeds and the resulting lot feeds with `hazard: null`.

### FH-4 - Medium - hazard health penalty charged four times a day

The hazard block at `livestock-tick.ts:1414-1465` has no `night` gate, so `hazardHealthPenalty` is applied in `herdSufficiency` on every phase (4/day), while `hazardMortality` is Night-only (`livestock-tick-helpers.ts:440`) and the notice is Night-only. A high-risk lot costs 8 health points/day, not the 2 the comment implies.

- Fix: gate the hazard block on `night` (matching the mortality and notice), or document and price an explicit per-phase exposure.
- Positive regression: one hazardous active lot over one day reduces health by 2 points at Night only.
- Negative regression: three non-Night phases leave `healthPct` unchanged.

### FH-5 - Low - high/medium hazard distinction is numerically dead

`feedHazardHealthFactor(4, 1)` and `feedHazardHealthFactor(2, 1)` both return `0` (`1 - (h-1)/1` clamps at zero), so `livestock-tick.ts:1452` produces the same factor, the same `hazardHealthPenalty` (2) and the same `hazardMortality` (0.02) for high-risk and medium-risk lots.

- Fix: call `feedHazardHealthFactor` with a tolerance proportional to the risk band (e.g. tolerance 2 for medium, 4 for high) or return a graded penalty.
- Positive regression: a high-risk lot yields a strictly worse factor than a medium-risk lot.
- Negative regression: a non-hazardous lot yields factor 1.

### FH-6 - Low - `release` cannot clear a stale assay stamp

`feedSafetyFollowup` (`registry-livestock-followups.ts:1335`) sets `quarantined: false` but leaves `hazardAssay`. Because `feedSafetyAssay` returns `hazardAssay` first (`livestock-depth.ts:475`), a lot held on suspicion and later dried/aerated remains `contaminated` at feed and sale (`livestock-sale-gate.ts:177`). The only cures are `replace` or `dispose`.

- Fix: have `release` clear or re-derive `hazardAssay` (e.g. `hazardAssay: feedSafetyAssay({...lot, hazardAssay: undefined})`), and document that a cleared lot can be re-sampled.
- Positive regression: hold a wet lot, dry it to 13%, release, then feed succeeds without `allowHazard`.
- Negative regression: a lot whose moisture is still 20% stays refused after release.

### FH-7 - Low - `MANAGE_LIVESTOCK_ACTIONS` omits dispatched actions

`src/farmbench/tools/livestock/registry-livestock.ts:3558` lists 30 actions but not `manage_feed_safety`, `wean` or `assess_copper_risk`, which the follow-up table dispatches (`registry-livestock-followups.ts:1598`).

- Fix: append the three action strings to the constant and to any docs generated from it.
- Positive regression: every key of the follow-up handler table appears in `MANAGE_LIVESTOCK_ACTIONS`.
- Negative regression: no duplicate entries.

### FH-8 - Medium - feed-safety disposal posts an inverted ledger entry

`feedSafetyFollowup` `action=dispose` (`registry-livestock-followups.ts:1338-1372`) removes the lot from inventory but posts `inventory` **debit** / `feed` **credit** for `lot.valueCents`. Inventory is an asset and feed an expense (`ledger.ts#CHART_OF_ACCOUNTS`), so the posting raises the inventory account while the physical lot is gone and reduces feed expense (improving profit). Correct double entry is debit `losses` (or `feed`) and credit `inventory`.

- Fix: swap the directions in the posting.
- Positive regression: after disposal the ledger `inventory` account equals the sum of remaining physical lot values, and the feed/loss expense rises by the disposed value.
- Negative regression: cash and `finance.cashCents` are unchanged by the disposal.

### FH-9 - Medium - copper-poisoning head loss has no livestock write-off

In `feedLivestock`, copper poisoning removes head and value through `applyCopperPoisoning` (the herd's `head`/`valueCents` fall), and only the vet cost is posted (`copperLedger`). Unlike Night mortality (`livestockWriteOffEntries`) and the sale paths (`registry-livestock.ts:2973`), the loss never reaches the ledger or P&L.

- Fix: post `livestockWriteOffEntries` for the removed value in the same handler.
- Positive regression: the copper dose posts one write-off equal to the removed herd value and the herd's value falls by the same amount.
- Negative regression: a clean dose posts no write-off.

### FH-10 - Low - TMR lot ids derive from the ledger length

`mix_tmr` mints `lotId = TMR-<year>-<day>-<ledger.postings.length + 1>` (`inputs.ts` ~line 1109). Length-based ids are exactly what the repo's canonical-sequence rule (`core/ids.ts#nextSequenceNumber`) avoids; a rollback or a replay that re-posts fewer entries can reuse an id.

- Fix: allocate from a persisted TMR sequence or `uniquePrefixedId` over existing TMR ids.
- Positive regression: two mixes in one day have distinct ids even if one batch is rolled back.
- Negative regression: an existing lot id is never overwritten.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | FH-1 |
| Medium | 6 | F4 (open), FH-2, FH-3, FH-4, FH-8, FH-9 |
| Low | 4 | FH-5, FH-6, FH-7, FH-10 |
