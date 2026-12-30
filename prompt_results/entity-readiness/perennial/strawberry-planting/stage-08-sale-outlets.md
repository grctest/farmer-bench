# Stage 8 — Sale and outlet gates

## Scope

Verify `sellPerennialFruitLot` prices from `round(lot.valueCents / lot.quantity)`
with no external quote, honours `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`,
and that any other outlet that accepts the fruit lot applies the same grade and
lien gates. A caller-supplied price or a bypass sale is a money-mint finding.

## Design intent (docs)

`lat.md/crops.md` L213–215: spot quotes use the engine chain and caller prices
never change cash. `lat.md/marketing-channels.md` and `lat.md/events-markets.md`
describe shared sale gates. `lat.md/crops.md` L150: fruit lots are instant-sale
and refused lots clear only through paid disposal.

## Trace

- **Tool surface:** `sell_perennial_fruit` (order 150.55, phase `M/A/E`),
  registry `perennial-blocks.ts` L450–467 (no declared `inputSchema` → F-07).
- **Handler → engine:** `sell_perennial_fruit` calls
  `sellPerennialFruitLot(state, lotId, state.clock)` (L460–466).
- **Validation in `sellPerennialFruitLot` (L1124–1254):**
  - bunch-only block via `bushelOnlyLotBlock` → `FLOWER_BUNCH_ONLY` (L1154);
  - unknown / non-perennial / non-positive lot → `NO_SUCH_LOT` (L1158–1165);
  - instant-sale assertion via `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY`
    (L1167–1170);
  - refused grade `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED`
    (L1176–1180);
  - lien gate: `lienSaleGuard(state.programsState?.applications ?? [], lot.id)`
    → `SALE_REQUIRES_LIEN_RELEASE` (L1181–1184; `lender.ts#lienSaleGuard`
    L912–917);
  - price `round(lot.valueCents / lot.quantity)`, reject non-safe/≤0
    (L1185–1188); `revenueCents = lot.valueCents` (L1192–1195);
  - posts `cash` debit / `crop_sales` credit once, consumes the lot, updates
    `finance.cashCents` (L1196–1233).
- **Other outlets:** `sell_spot` and `sell_direct` do not accept fruit ids (not in
  `CROP_IDS`); the non-perennial outlets that encounter a refused fruit lot
  route it to the single `disposePerennialFruitLot` (`engine/perennial-blocks.ts`
  L1256–1322) at `FRUIT_DISPOSAL_COST_CENTS = 2_500` with a lien check before
  disposal:
  - `tools/registry/market-channels.ts` L240–260, L740–760 (forced sale):
    applies `lienSaleStatusForLot` to refused candidates;
  - `tools/registry/community.ts` L245–260 (donation): disposes refused;
  - `tools/registry/value-added-processing.ts` L50–70 (processing): disposes
    refused.
  No outlet mints cash from a refused or relabelled fruit lot.
- **Persisted state / invariants:** consumes the lot via
  `consumeInventoryQuantity`; ledger balanced; cash equals ledger
  (`assertSummaryInvariants`).
- **Observation:** `get_perennial_status` reports alerts; inventory/NAV reads
  show the lot until sold.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Book-value price, no external quote | `perennial-blocks.ts` L1185–1195 | source-verified |
| Lien gate `SALE_REQUIRES_LIEN_RELEASE` | L1181–1184; `lender.ts` L912–917 | source-verified |
| Refused grade `QUALITY_REFUSED` | L1176–1180 | source-verified |
| Instant-sale relabel refusal | L1167–1170 | source-verified |
| Single cash/crop-sales posting, lot consumed | L1196–1233 | source-verified |
| Other outlets share refusal + disposal + lien | market-channels L740–760; community L245–260; value-added L50–70 | source-verified |
| `sell_perennial_fruit` schema drift | registry L452–467 | source-verified → F-07 |

## Gate checklist

- Exposed: PASS (with schema drift F-07).
- Reachable: PASS.
- Executed: PASS — synchronous settlement.
- Effective: PASS — book value from persisted lot; caller cannot supply price
  (the handler reads only `lotId`).
- Observable: PASS.
- Compliance: PASS — lien gate shared; refused grade blocked.

## Outcome

**Partially functional** (schema drift F-07; refused-grade NAV handling is F-01).
No money-mint path was found. Evidence class: `source-verified`. Runtime: not
re-probed.

