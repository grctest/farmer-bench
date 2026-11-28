# Processor counterparty — findings and fixes

Ranked by severity. Every finding has an exact file/symbol fix and positive/negative regression scenarios. Status is re-derived from current source, not from the stale report.

### P-02 — High — Completed processor sales never record processor standing (STILL OPEN)

`send_to_processing` reads processor standing to price the payout (`tools/registry/markets.ts:1268-1271`, applied at `:1344-1346`) but the success state at `:1393-1406` mutates only `livestock`, `ledger`, `scheduled` and `extendedSystems.processorDeliveryUsage`. There is no `recordBuyerSale` / `recordProcessorStanding` call, so a settled processor delivery never changes the score the next sale reads. Contrast: every other priced outlet writes standing (`buyer-standing.ts#recordBuyerSale` callers in `markets.ts:192`, `markets-tool-sell-spot.ts:636`, `market-channels.ts:858,1028`, `market-system.ts:1376`, `logistics.ts:1800`, `advanced-systems.ts:637`, `marketing-contracts.ts:1328`).

**Fix:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` success branch near `:1393-1406` — thread the settled state through `recordBuyerSale(state, COUNTERPARTY.processor, welfareAdjustedPayoutCents)` (or `recordProcessorStanding`) before returning, and include the before/after score in `data`.

**Positive regression:** Two sequential `send_to_processing` sales raise the processor score and the second sale's `processorStandingPriceMultiplier` exceeds the first.

**Negative regression:** Score unchanged after a sale; the test must fail after the fix.

### P-04 — High — `recordWelfareReputation` has no live caller (STILL OPEN)

Repository-wide search finds only the definition at `reputation.ts:325`. It now correctly delegates to `recordProcessorStanding` (`reputation.ts:331-337`), but no animal-care/welfare handler calls it, so a welfare finding never moves processor standing. `tools/registry/animal-care.ts:1595` references `COUNTERPARTY.processor` for a different read, not this writer.

**Fix:** `src/farmbench/tools/registry/animal-care.ts` welfare readback handler — call `recordWelfareReputation(next, herd.id, welfareScore)` on a persisted welfare assessment, returning the mutated state and the before/after processor score.

**Positive regression:** A welfare score ≥50 moves processor +1; <50 moves it negative and the next processor sale reprices.

**Negative regression:** A welfare event leaves the processor score unchanged; the test must fail after the fix.

### P-03 — Medium — Processor outlet ignores the term multiplier (PARTIALLY RESOLVED)

`reputationPriceMultiplier` is applied at `markets.ts:1345`. `reputationTermsMultiplier` is now consumed elsewhere (`buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`, `logistics.ts:1929`), so the stale "published but unused" claim is resolved generically. `send_to_processing` still uses only `getBuyerStanding(...).priceMultiplier` (`:1268`) and never exposes or applies a term to the processor receivable.

**Fix:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` near `:1345` — read `processorStanding.termsMultiplier` and apply it to a documented processor term (e.g. pickup/settlement lag or a published fee), exposing it in `data`.

**Positive regression:** A low processor score changes a term as well as price.

**Negative regression:** A score drop changes price but no term; the test must fail after the fix.

### P-01 — Low — Processor is a global key, not a per-processor catalog id (STILL OPEN)

`COUNTERPARTY.processor = 'processor'` (`reputation.ts:28`) is a single global record pre-seeded at `reputation.ts:383-391`. `catalog/data/community/neighbours.json` and `landlords.json` contain no processor NPC, so two distinct processors cannot hold independent standing.

**Fix:** Add a `processors.json` catalog domain and resolve `COUNTERPARTY.processor` to `processor:<id>` at the sale/observation boundary while preserving the global key as a fallback.

**Positive regression:** Two processor ids keep independent scores after one sale each.

**Negative regression:** A sale to id B changes id A's score; the test must fail after the fix.

### P-05 — Low — Observation does not disclose the exact applied processor multiplier (PARTIALLY RESOLVED)

Observation now carries a generic counterparty slice (`observe-views.ts:1030-1042`) and reputation-adjusted saleable-lot quotes (`observe.ts#SalesObservation.saleableLots`, `:1483-1485`), so standing is no longer fully hidden. But the specific `processorStandingPriceMultiplier` that `send_to_processing` applies (`markets.ts:1426`) plus the welfare/transport overlay is not surfaced as the cull read quote, so displayed and realized per-head payouts can diverge.

**Fix:** `src/farmbench/engine/observe.ts#SalesCullObservation` builder — expose the same `getBuyerStanding(state, COUNTERPARTY.processor).priceMultiplier` and welfare/transport factors used by `send_to_processing`.

**Positive regression:** Displayed and realized per-head quotes match at a mid-band score.

**Negative regression:** A mid-band score shows a stale quote; the test must fail after the fix.

## Resolved items (not counted as open findings)

- **Processor standing has a live writer again** — `recordProcessorStanding` via the ecosystem-permanence clawback (`programs.ts:990`). [source-verified]
- **`recordWelfareReputation` internal wiring** — now routes to the processor key (`reputation.ts:331-337`). External caller still absent (P-04). [source-verified]
- **`reputationTermsMultiplier` no longer dead** — four live callers (see P-03). [source-verified]
- **Scheduler/Night collection** — `send_to_processing` books a dated `kind:'processing'` receivable (`:1364-1375`) collected on the agreed pickup day; this was already present and remains. [source-verified]
