# Processor counterparty — findings and fixes (source-first re-audit)

Status is re-derived from current source, not from the stale report. Evidence class for every item below is **source-verified** unless marked otherwise.

### Open — P-03 (Medium) — Processor outlet ignores the term multiplier

`reputationPriceMultiplier` is applied at `tools/registry/markets.ts:1376-1378`. `reputationTermsMultiplier` is consumed generically (`buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`, `logistics.ts:1929`), so the stale "published but unused" claim is resolved globally. `send_to_processing` still uses only `getBuyerStanding(...).priceMultiplier` (`markets.ts:1300-1303`, `:1377`) and never exposes or applies a term to the processor receivable.

- **Fix:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` near `:1377` — read `processorStanding.termsMultiplier` and apply it to a documented processor term (pickup/settlement lag or a published fee), exposing it in `data`.
- **Positive regression:** a low processor score changes a term as well as price.
- **Negative regression:** a score drop changes price but no term; the test must fail after the fix.

### Open — P-01 (Low) — Processor is a global key, not a per-processor catalog id

`COUNTERPARTY.processor = 'processor'` (`reputation.ts:28`) is a single global record pre-seeded by `createReputationState`. `catalog/data/community/neighbours.json` and `landlords.json` contain no processor NPC, so two distinct processors cannot hold independent standing.

- **Fix:** add a `processors.json` catalog domain and resolve `COUNTERPARTY.processor` to `processor:<id>` at the sale/observation boundary while preserving the global key as a fallback.
- **Positive regression:** two processor ids keep independent scores after one sale each.
- **Negative regression:** a sale to id B changes id A's score; the test must fail after the fix.

### Open — P-05 (Low) — Observation does not disclose the exact applied processor multiplier

Observation carries a generic counterparty slice (`observe-views.ts:754-763`) with `priceMultiplier: reputationPriceMultiplier(record.score)`, and reputation-adjusted saleable-lot quotes, so standing is no longer fully hidden. But `send_to_processing` applies `getBuyerStanding(...).priceMultiplier` which also includes `regulatorComplianceFactor` (`buyer-standing.ts:100-113`) plus a welfare/transport overlay (`markets.ts:1351-1378`); the observation slice omits the compliance factor and overlay, so displayed and realized per-head payouts can diverge.

- **Fix:** `src/farmbench/engine/observe-views.ts` counterparty builder near `:761` — expose the same `getBuyerStanding(state, COUNTERPARTY.processor).priceMultiplier` and welfare/transport factors used by `send_to_processing`.
- **Positive regression:** displayed and realized per-head quotes match at a mid-band score.
- **Negative regression:** a mid-band score shows a stale quote; the test must fail after the fix.

### Resolved — P-02 (was High) — Completed processor sales now record standing [source-verified]

The success branch calls `recordWelfareReputation(state, herd.id, welfare.score)` (`markets.ts:1426-1434`) and computes before/after scores; that helper delegates to `recordProcessorStanding` (`reputation.ts:366-378`, `:301-307`). The literal "no reputation write on sale" gap no longer reproduces. Caveat: the delta is welfare-derived rather than payout-derived via `recordBuyerSale`, which is why a residual term/observation gap is retained as P-03/P-05.

### Resolved — P-04 (was High) — `recordWelfareReputation` has a live caller [source-verified]

The only prior caller was the definition at `reputation.ts:366`. A live caller now exists at `markets.ts:1426`; the earlier `animal-care.ts:1595` reference remains a different read. No regression fix is needed for this item.

## Other resolved items (not open findings)

- **Processor standing has a live writer** — `recordProcessorStanding` via ecosystem-permanence clawback (`tools/registry/programs.ts:990`). [source-verified]
- **`reputationTermsMultiplier` no longer dead** — four live callers (see P-03). [source-verified]
- **Scheduler/Night collection** — `send_to_processing` books a dated `kind:'processing'` receivable (`:1396-1407`) collected on the agreed pickup day. [source-verified]
