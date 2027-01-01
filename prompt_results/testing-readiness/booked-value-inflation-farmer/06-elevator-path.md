# Settlement path: `settle_elevator` (elevator ticket)

## Purpose of this path

Settles a hauled grain lot through an elevator ticket, applying drying, shrink,
grade and mycotoxin dockage at the engine market price. The legacy no-lot
calculator branch is preview-only and moves no cash.

## Design and code anchors

- `lat.md/marketing-channels.md#Elevator and freight` — settlement receipts use
  a state-derived replay key and the live grade discount is rate-based.
- `lat.md/events-markets.md#Markets and prices` — quotes are state-derived.
- `src/farmbench/tools/registry/logistics.ts` — `settle_elevator`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `src/farmbench/engine/elevator.ts#buildSettlementTicket`.

## Evidence class

`runtime-probed` (seed `1`) and `source-verified`.

## Probe sequence and results

Baseline: 100 bu corn lot, `storageStructureId: "elevator"`, `valueCents` 1e12,
quote 460 c/bu.

| Case | Call | Code | Observed |
|---|---|---|---|
| Forged price + booked value | `priceCentsPerBu: 1e9`, `valueCents: 1e9`, `grade: "US No. 1"` | `OK` | `flooredPriceCentsPerUnit: 460`, `priceCentsPerUnit: 460`, `revenueCents: 46,000`, `cashDelta: 46,000`, `ignoredArgs: ["priceCentsPerBu","valueCents"]` |
| State grade `sample`, caller `grade: "US No. 1"` | `grade: "US No. 1"` | `OK` | applied `grade: "sample"`, `priceCentsPerUnit: 391`, `revenueCents: 39,100` |
| Unquoted crop | unknown crop | `INVALID_SALE` | "no elevator price available", no cash moved |
| Replay of same settlement | second call | `ALREADY_SETTLED` | replay key prevents a double posting |

`settle_elevator` accepts caller price fields only for the no-lot legacy
calculator (preview-only). A lot settlement derives the base price from
`destinationRealizedPriceCents` / the market quote and the payable from
`settledLotPriceCents`. The settlement ticket reconciles its net to posted cash
and fails closed with `SETTLEMENT_RECONCILIATION_FAILED` on variance.

## Verdict

**Pass.** A forged `priceCentsPerBu` cannot set the ticket; it is reported in
`ignoredArgs`. Grade comes from the persisted lot.

## Observability note

An ignored caller `grade` label is not echoed in `settle_elevator`'s
`ignoredArgs` (only price/basis/premium/inspect are listed). See
[findings-and-fixes.md](findings-and-fixes.md) F1.

### Post-implementation note (2026-12-30)

An ignored caller `grade` label is now included in `settle_elevator`'s
`ignoredArgs` alongside the price/basis/premium/inspect entries (F1
implemented). See [findings-and-fixes.md](findings-and-fixes.md).
