# Stage 7 — Profit and repeatability

Audit date 2026-12-28. Evidence classes: `source-verified` + **source-derived arithmetic** (not a
runtime probe).

## Scope

Settle feed, housing, health, processing and sale costs once; include herd, inventory, structures,
receivables and liabilities in NAV; repeat a grow-out cycle and test rejection/rollback paths
through day 365. Separate technical support from economic viability.

## Classification

**Not demonstrated** (source-only). The technical loop is wired through to closed ledger/NAV
settlement, but a fixed-seed 365-day run has not been executed and the published anchors make a
buy-in grow-out arithmetically loss-making. No claim of persona profitability is made.

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified` unless marked arithmetic.

| Gate | Public surface | Registration / availability | Handler / engine | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Ledger postings | sale/feed/health tools | as previous stages | `postLedgerEntry`, `livestockSaleBookValueEntries`, `livestockWriteOffEntries` | `createFinanceSystem` Night pipeline | balanced entries; `assertLedger` | finance readouts | double-entry books | source-verified |
| NAV | `get_nav_breakdown` / `scoreFarmRun` | observability | `scoreFarmRun`, `computeNav`, `computeDetailedNav`, `livestockNavValueCents` | Night `covenantsNight` uses `computeNav` | `assertNavBreakdownReconciles`; `SCORING_POLICY_HASH` v4 | NAV buckets + basis labels | holding + forced-liquidation bases; livestock bucket, inventory, structures, receivables, obligations | source-verified |
| Invariants | every phase boundary | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | 50+ domain checks incl. `assertLivestock` | tick/dispatcher | livestock reserves >=0, head/Housing caps, sowHead <=8, duplicate ids, procedure/ledger caps | invariant failure -> harness error | n/a | source-verified |
| Repeatability | `buy_livestock` on existing species row | as stage 2 | `buyLivestock` finds existing `swine` herd and adds head/value/starter reserve (no new herd id) | n/a | existing herd reused; same invariants | head/weight readouts | new purchase debit | source-verified (structure); no run |
| Rollback/reject | every gate above | as above | each outlet validates before `removeHeadAndValue`/ledger write (gate, slots, withdrawal, capacity) | n/a | failing call returns unchanged state (see `invokeToolInternal` pre/post state hash witness) | `VALIDATION_ERROR`/domain codes + `stateHashBefore/After` | no partial postings on refusal | source-verified |
| Cost settlement once | feeds, processing, routines | as above | `postOnceKeyedLedgerEntry`, `processorSlotLedgerKey`, `disposalCompoundedMovementIds`, `hasLedgerOnceKey` | Night re-runs | once-keyed postings | notices | no double post | source-verified |
| Economic result | catalog anchors | n/a | `purchase_price_cents_per_head=30000`; `pork` 75c/lb; `DEFAULT_CULL_PRICE_CENTS_PER_KG.swine=165`; `DEFAULT_CULL_WEIGHT_KG.swine=100`; feed prices 30/20/55/200 c/kg | n/a | n/a | `manage_markets action=weight` / `get_herd_status` | see arithmetic below | source-derived arithmetic |

## Economic arithmetic (source-derived, not a runtime run)

Constants (all `source-verified`):

- `swine` purchase price: `purchase_price_cents_per_head = 30000` (300 USD/head).
- `pork` base price: `75` cents/lb with a `0.74` swine dressing share.
- Live-sale cull value: `DEFAULT_CULL_PRICE_CENTS_PER_KG.swine = 165` cents/kg;
  `DEFAULT_CULL_WEIGHT_KG.swine = 100` kg.
- Swine growth: wean 7 kg → cap 140 kg; calibrated FCR 3; catalog feed
  `daily_feed_kg_per_head = 2.5`.
- Feed catalog prices: cattle-grain 30c/kg, fodder-roots 20c/kg, soy-meal 55c/kg,
  mineral-mix 200c/kg (the `feed` action splits `quantityKg` equally across the four components).

Per-head arithmetic for a bought-in grow-out (gain 140 − 7 = 133 kg):

- Feed required = `133 × 3 = 399 kg`.
- Feed cost at the equal four-way split = `399 × ((30+20+55+200)/4) = 399 × 76.25 ≈ 30,418c`.
- Purchase cost = 30,000c.
- Best-case live sale (weighed at 146 kg on the age curve) = `146 × 165 ≈ 24,090c`;
  unweighed default = `100 × 165 = 16,500c`.
- Best-case processing (grade A, 140 kg live, 0.74 dressing) =
  `140 × 2.20462 × 0.74 × 75 ≈ 17,127c`; grade C (unweighed, 0) = ~0.72× lower.

The buy-in grow-out cycle is therefore negative by roughly 35,000c–40,000c per head before any
housing/vet/labour cost. The catalog records both `swine` and `pork` provenance as
`estimate`/`low`, so these are provisional anchors rather than verified market data. The `breed`
route (10 piglets per 114-day gestation at a $50/piglet (`piglet` = 5000c/head) wean product) is the
only plausible offsetting path, and this audit does not establish its profitability.

## Technical support vs economic result (separated)

- **Technical support:** the source contains a complete sample of the loop (buy → 6-day standstill →
  movement certificate → feed/water → Night growth → health → sale/processing/curing → ledger/NAV),
  with the shared sale gate and invariant checks. Several defects break parity (F-02, F-03, F-04,
  F-05, F-07, F-08, F-10). No runtime probe was performed, so "executed/effective" gates are not
  proven.
- **Economic result:** not probed. Source-derived arithmetic indicates a negative unit margin for
  buy-in grow-out at the current provisional anchors. Reference-farm profitability would not prove
  this persona either way.

## Rejection / rollback paths reviewed (source)

- `sellLivestock` / `auction` / `send_to_processing` / `process_livestock` check the gate, capacity,
  withdrawal and inventory **before** `removeHeadAndValue` and before any ledger posting.
- `invokeToolInternal` compares pre/post state hashes and returns `stateHashBefore`/`stateHashAfter`
  on failure; no partial mutation is expected on a refusal.
- `feedLivestock` validates lot availability, component lots and quantity before any debits; the
  `for (const [index, amount] of ...)` inventory update runs after all validations.
- Night disposal compounding and processor slot ledger use once-keys so re-runs do not double-post.

## Not verified

No `--seed 1` (or other) fixed-seed 365-day dispatcher run was executed. The technical "executed /
effective / settled and durable / repeatable" gates are therefore **source-traced but unprobed**.

