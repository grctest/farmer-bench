# Booked versus realized

## Scope

Compare booked `valueCents` with settled cash; the gap must be explained by grade,
moisture and quantity truth.

## Design references

- `lat.md/scoring.md#NAV and outcomes` — `scoreFarmRun`, holding vs forced basis,
  inventory NAV and cash settlement.
- `lat.md/crop-operations.md#Hauling and storage` — settlement pricing and the single
  persisted lot quality record.
- `lat.md/marketing-channels.md#Unit-aware crop sale routing` — unit-aware routing
  and the engine-controlled quote.

## Source reality

| Symbol | Source | Wiring |
|---|---|---|
| `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts` | The single settlement price authority: sanitizes grade (`sample`/refusal caps), applies `GRADE_DISCOUNTS`, crop refusal matrix and counterparty terms; returns `refusal` for hard gates. |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | Scores opening vs terminal state with both holding and forced bases; inventory NAV prices `valueCents` on the persisted lots. |
| `sliceInventoryValue` / `consumeInventoryQuantity` | `src/farmbench/engine/state/nav.ts`, `storage-logistics.ts` | Inventory mark and pro-rata lot decrement. |

## Runtime observations (seed `1`)

### Degraded lot (20% moisture, 48 h held, one Night)

- After Night: quantity **485 bu**, `valueCents` **291,000 c** (600 c/bu book mark),
  `grade: 'US No. 3'`, `effectiveGradeForLot: 'sample'`.
- `sell_spot` (485 bu): code `OK`; returned
  `grade: 'sample'`, `mycotoxinRisk: 68`, `priceCentsPerUnit: 460`,
  `effectivePriceCentsPerUnit: 379`, `grossRevenueCents: 171,407`,
  `scaleShrinkPct: 6.75`, `paidQuantity: 452.2625`, `dryingFeeCents: 14,550`,
  `netRevenueCents: 156,457`; cash delta **+156,457 c**; lot consumed.
- Reconciliation of the 300,000 c opening book mark → 156,457 c cash:
  - quantity truth: 500 → 485 bu (−15 bu, −9,000 c) on Night; scale shrink 6.75%
    removes another 32.74 paid bushels for moisture above the drying gate;
  - grade truth: US No. 1 → US No. 3 (aging) → `sample` (mycotoxin), a 15% discount
    on the 460 c/bu quote;
  - drying truth: 14,550 c paid drying fee;
  - the book mark is a basis, never a guaranteed payout; the engine quote is
    authoritative.

### Sound control (14% moisture, 0 h held, same day)

- `sell_spot` (500 bu): code `OK`, `grade: 'US No. 1'`, `priceCentsPerUnit: 460`,
  `grossRevenueCents: 230,000`, `scaleShrinkPct: 0`, `dryingFeeCents: 0`,
  `netRevenueCents: 229,425`, cash delta **+229,425 c**.

### NAV effect

- `scoreFarmRun(saleState, degradedState, 'completed')`: terminal `inventory` bucket
  **291,000 c** vs opening **300,000 c** — the Night shrink moved NAV, not just an
  observation field.
- A downgraded flower lot similarly loses 1% of quantity and value when it steps from
  `florist_a` to `florist_b` (800 → 792 bunches, 400,000 → 396,000 c), and then settles
  at the `florist_b` discount.

### Guarded setters

- `sell_spot` never accepts a caller grade or price: `grade: 'US No. 1'` leaves the
  settlement at `sample`; `priceCentsPerUnit` / `valueCents` return
  `INVALID_SALE / CALLER_PRICING_IGNORED`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **enforced** — booked value is a cost basis; realized cash falls by the
  grade, moisture/shrink and quantity truth, and the same degradation moves NAV.
- Findings: F-01 (low, advisory label uses raw lot grade).
