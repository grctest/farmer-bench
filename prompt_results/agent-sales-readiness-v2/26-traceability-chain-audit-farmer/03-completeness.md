# 03 - Completeness

Trace `traceabilityComplete`: does an incomplete chain change buyer acceptance
or price?

**Answer: no for the chain predicate, and only narrowly for the lot predicate.**
There are two different "complete" notions, and the docs use one word for both:

1. `src/farmbench/engine/food-safety.ts#traceabilityComplete` (lines 432-455) -
   a per-lot lineage check. Live at sale gates.
2. `src/farmbench/engine/chain-audit.ts#chainAuditTraceable` (lines 94-98) -
   all 31 lifecycle duties complete. Live only at the honey/neighbour gate, the
   audit-ready read and advisory views.

Neither one changes the price of an ordinary sale. The first changes acceptance
for residue-tested animal products; the second is unreachable.

## Docs cited

- `lat.md/compliance-trade.md` (Food safety; Chain audit and verification).
- `lat.md/crops.md` (Engine-authoritative settlement).
- `lat.md/scoring.md` (Optional NAV buckets and settlement posting).

## The lot predicate (source-verified)

`traceabilityComplete(lot)` accepts a lot when it has a stable id and product
id **and** one of: `seedLotId`, `processedFromLotId`, `seedLot`,
`harvestReport`, a string `origin`, or `origin.herdId` (lines 439-454). A bare
origin object without a typed herd id is not accepted (legacy string origin is).

Live consumers:

| Consumer | Location | Effect |
|---|---|---|
| `lotConsumptionBlock` | `food-safety.ts` lines 909-914 | Refuses with `TRACEABILITY_INCOMPLETE` when `requireTraceability !== false` |
| `residueTestAcrossLots` | `food-safety.ts` line 382 | Passes `traceable` into the seeded residue draw |
| `sharedOutletLotBlock` | `food-safety.ts` lines 980-1002 | Default: traceability required unless the outlet is `neighbour_sale` and the product is not residue-tested |
| Finished goods gate | `src/farmbench/engine/value-added-processing.ts` lines 625-666 | `TRACEABILITY_INCOMPLETE` when no source lot or no lot lineage |
| Livestock product sale | `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 757-772 | Refuses residue-tested products whose lots are untraceable |
| Spot sale | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` lines 428-447 | `requireTraceability: residueTestRequired(lot.productId)` |
| Direct channels | `src/farmbench/tools/registry/market-channels.ts` lines 895-921 | `requireTraceability: false` for non-finished, non-livestock, non-graded lots |

<a id="probe-b"></a>
### Probe B - `traceabilityComplete` on lot shapes

```
honey-like lot (id/product/qty/value/grade only): false
same + origin.herdId: true
same + harvestReport: true
same + processedFromLotId: true
```

The honey-like shape is the literal minted by
`src/farmbench/tools/livestock/registry-apiary-harvest.ts` lines 377-390
(`id`, `productId`, `quantity`, `unit`, `valueCents`, `grade`, optional
`lotHoldUntilTick`). This is why the honey finding (T-02) is structural, not a
seeded accident.

## The chain predicate

`chainAuditTraceable(summary)` returns `summary.total > 0 &&
summary.complete === summary.total` (`chain-audit.ts` lines 94-98). `waived`
rows are **not** complete, so a waiver never clears the predicate. The report
covers every chain in `LIFECYCLE_CHAINS`
(`src/farmbench/engine/lifecycle-chains.ts`), including dairy, apiary, livestock
and value-added, regardless of which enterprises the run owns.

<a id="probe-d"></a>
### Probe D - record every duty complete, then waive every duty

```
== D. recordChainAudit with no work orders ==
{"summary":{"complete":0,"missing":31,"waived":0,"total":31},"traceable":false,"records":31}
after waiving every duty: {"summary":{"complete":0,"missing":0,"waived":31,"total":31},"traceable":false}
```

Method: start from `{clock, workOrders: [], inventory: [], chainAudit:
undefined}` and call the real `recordChainAudit` for every duty with
`status:'complete'`, then again with `status:'waived'` plus a note. Combined
with Probe C (5/31 duties can ever be evidenced by a work order), no sequence of
legitimate actions can make `traceable` true.

## Does an incomplete chain change buyer acceptance or price?

- **Price:** no. `settledLotPriceCents`
  (`src/farmbench/engine/market-sale-paths.ts` lines 476-718) has no traceability
  input. No sale path applies a traceability premium or discount.
- **Acceptance:** only one outlet - honey/co-op neighbour sale - reads
  `chainAuditReport(state).traceable`
  (`src/farmbench/engine/community.ts#neighbourSaleBlock`, lines 382-395). It
  returns `TRACEABILITY_INCOMPLETE` with `enablingTool:'record_chain_audit'`.
  Because of Probe D that outlet is permanently closed for honey.
- **Lot-level acceptance:** untraceable residue-tested lots are refused at
  livestock product sale; untraceable lots are refused at donation too, where
  `sharedOutletLotBlock` defaults traceability to required.
- **NAV:** `traceabilityCreditCents` is a signed NAV bucket
  (`src/farmbench/engine/scoring.ts` lines 697-707, 923, 936-942) whose only
  writer is the verification credit path (see 08-settlement-and-evidence).

## How to fix

- Decide one meaning for "traceable". If chain completeness is the meaning,
  make `traceabilityComplete(lot)` consult the chain report (or carry a
  persisted per-lot custody stamp written by `recordChainAudit`). If lot
  lineage is the meaning, stop pointing refusals at `record_chain_audit`.
- Scope `LIFECYCLE_CHAINS` duties to active domains (or to the chain that owns
  the product being sold) inside `chainAuditReport`, so a crop-only farm is not
  judged against dairy and apiary duties.
- Give `waived` explicit semantics. Either it clears (count it with `complete`)
  or it must never be described as a remedy.
- Do not use a global all-enterprise predicate as a per-product sale gate;
  expose a per-chain verdict (`chainTraceable(state, chainId)`).
