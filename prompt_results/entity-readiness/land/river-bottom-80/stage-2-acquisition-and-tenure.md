# Stage 2 — Acquisition and tenure (`buy_land` / `sell_land` for `river_bottom_80`)

**Stage verdict: Partially functional** (source-verified). Cash/NAV/mortgage economics and the tenure flip are live and correctly state-derived, but the acquisition-created field drops `flood_risk` (RB-01, High) and no invariant catches it (LAND-D, Medium).

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. `river_bottom_80` is not a starting lease, so `buy_land` creates a new field (the buyout branch does not apply). Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `buy_land` (leases, order 29, `M/A/E`) | Hand-written closed `inputSchema`: `parcelId`/`parcel_id` (anyOf required), `financed`, `amountCents`, `dry_run`; `additionalProperties: false` | Handler reads catalog parcel, posts land/cash/term_loan, flips tenure to `owned`, creates field, records basis, persists revalued market value and mortgage | `tools/registry/leases.ts#leasesToolEntries` (767–1040) | source-verified |
| Exposed | `bid_on_land_auction` sale path (leases, order 107, `M/A/E`) | Generated schema with required `auctionId`/`auction_id` and `bidCents`/`bidCentsPerAcre`/`bid`; committed manifest confirms | Engine reserve from catalog price/soil/cycle, caller price args echoed as `ignoredArgs`, posts closing costs and adds owned parcel + field | `tools/registry/land-auctions.ts:362–380, 575–666`; `registry.ts#REQUIRED_TOOL_ARGS` (535–538); `docs/reference/tools/leases-8.json` | source-verified + committed-artifact |
| Reachable | price / tenure | `parcel.purchase_price_cents_per_acre = 520000` (non-null), so `NOT_FOR_SALE` is not returned; `ALREADY_HELD` blocks duplicates; cash or 80% LTV financing required | `priceCents = 520000 × 80 = 41,600,000`; `parcelClosingCostsCents = 2% = 832,000`; `totalCents = 42,432,000`; financed min down = `parcelMinimumDownPaymentCents(...) = 8,486,400` (80% LTV of total) | `parcel-transfers.ts#parcelClosingCostsCents` (83–88), `#PARCEL_CLOSING_COST_PCT=2` (11), `#parcelMinimumDownPaymentCents` (61–80); `leases.ts:824–862` | source-verified |
| Executed | dispatcher normalization | `normalizeToolArgKeys` mirrors snake/camel before handler; `validateToolArgs` enforces closed schema; idempotency key on name+args+phase+round | Accepted tool call commits replacement state only after guard chain | `tools/registry.ts`, `runner/dispatcher.ts#invokeToolCore`, `runner/tool-validation.ts#validateToolArgs` | source-verified |
| Effective | state-derived economics | `revaluedLandQuoteCents` bounds mark from persisted basis; `recordPurchaseBasis` stores basis; `mortgageLoan` scheduled | `ledger` debit `land` total, credit `cash` down, credit `term_loan` mortgage; `finance.cashCents` read back from ledger; `ownedParcel.tenure='owned'`, `marketValueCents` persisted | `leases.ts:893–947`; `parcel-transfers.ts#revaluedLandQuoteCents` (34–59) | source-verified |
| Effective | tenure flag / NAV | Owned parcel contributes `marketValueCents` in `computeNav`; leased parcel contributes contracted rent only | `scoring.ts#landMarketValueCents` (owned only) and `#contractedLeaseRentCents` (leases) | `scoring.ts:1505–1524` | source-verified |
| **Hidden state gap** | field features | New field literal sets `id`, `parcelId`, `acres`, `soil`, `trafficable`, `gddAccrued`, `soilClass` but **not** `parcelFeatures` or `distanceToWaterM`; auction `fieldForParcel` identical | Persisted acquired field for `river_bottom_80` has no `flood_risk`; `_land` parcel record also omits features | `leases.ts:984–994`; `land-auctions.ts#fieldForParcel` (45–69) called at 487–493; `engine/scenario.ts:714` (opening contrast) | source-verified — **RB-01** |
| Observable | result readout | `buy_land` returns `priceCents`, `closingCostsCents`, `totalCents`, `downPaymentCents`, `mortgageCents`, `marketValueCents`, `fieldId`, `ignoredArgs` | No hidden caller-forged value; price always catalog-derived | `leases.ts:1012–1036` | source-verified |
| Settled | ledger once | Single `postLedgerEntry` per purchase with balanced legs; `assertLedgerBalanced` on state check | No double posting; mortgage appears in `finance.termLoans`; property tax later keys off owned acres | `leases.ts:893–918`; `ledger.ts#postLedgerEntry`, `state/invariants.ts` | source-verified |
| Invariant | parcels | `assertLand` requires owned market value; no field/acre/feature parity check | RB-01 corruption survives the nightly gate | `state/invariants.ts#assertLand` (1659–1673) | source-verified — **LAND-D** |
| Repeatability | second purchase | `ALREADY_HELD` on second `buy_land` (lease/owned); auction `ALREADY_HELD` when parcel in `state.land.parcels` | Non-destructive refusal, state unchanged | `leases.ts:810–823`; `land-auctions.ts:352–358` | source-verified |

## Complete trace

1. **Schema/registration:** `buy_land` is order 29, domain `leases`, phase `M/A/E`, with a closed schema that requires one of `parcelId`/`parcel_id` and admits `financed`, `amountCents`, `dry_run`. `bid_on_land_auction` (order 107) uses the generated schema whose required alternatives are `auctionId`/`auction_id` and `bidCents`/`bidCentsPerAcre`/`bid` (`registry.ts#REQUIRED_TOOL_ARGS`), matching handler reads; both spellings are alias-normalized at dispatch. No duplicate/shadow registration exists (`TOOL_BY_NAME` throws on duplicates).
2. **Availability:** no domain prerequisite or `LIVESTOCK_ONLY_TOOLS` gate applies to these verbs; the catalog says `river_bottom_80` is acquire-able (520,000¢/acre), so an agent with cash (or the financing path) can reach them in M/A/E.
3. **Handler → engine mutation:** `buy_land` recomputes price from catalog acres × per-acre price, charges 2% closing (`PARCEL_CLOSING_COST_PCT = 2`), enforces the 80% LTV floor when financed, posts one balanced ledger entry (`land` debit; `cash` credit of down payment; `term_loan` credit of mortgage), records the purchase basis, sets `tenure: 'owned'` and a bounded `marketValueCents = revaluedLandQuoteCents(...)`, schedules the mortgage, and appends a new field. The auction sale path is equivalent and additionally caps the NAV mark at cash paid (`land-auctions.ts:593–600`) so a discounted reserve cannot mint NAV.
4. **Scheduler/Night:** no Night work order binds the purchase — both paths settle synchronously. Subsequent mortgage interest/property tax run through the finance Night composer (`finance-system.ts`, `finance/lending-night.ts`, `property-tax.ts`), out of scope here except that owned acres now accrue property tax.
5. **Persisted state/invariants:** `state.land.parcels` gains an owned record with market value (and optional `mortgageBalanceCents`); `state.fields` gains a field; `assertLand` checks only market-value presence/mortgage legality — it does not verify that the new field carries the parcel's `flood_risk`.
6. **Observation/ledger:** result data names every economic input and `ignoredArgs`; `get_field_status` still reports `floodRisk: true` via the catalog fallback, masking the state divergence from the agent.
7. **Guard paths:** `UNKNOWN_PARCEL`, `ALREADY_HELD`, `NOT_FOR_SALE`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` (LTV floor) and `PRECONDITION_FAILED` all return the input state unchanged.

## Findings for this stage

- **RB-01 (High)** — persisted `flood_risk` dropped on acquisition; see `findings-and-fixes.md`.
- **LAND-D (Medium)** — `assertLand` does not guard parcel↔field parity; see `findings-and-fixes.md` and stage 12.

Resolved here: capital gain is a bounded revaluation (`revaluedLandQuoteCents`), the 80% LTV down-payment floor is enforced, and the funded LTV fix is live in `buy_land` (current-implementation notes). LAND-B (buyout-from-another-parcel) does not apply: `river_bottom_80` has a published price and is not a starting lease.
