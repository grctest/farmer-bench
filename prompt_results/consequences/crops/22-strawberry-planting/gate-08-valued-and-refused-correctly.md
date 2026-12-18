# Gate 8 — Valued and refused correctly

**Verdict: PARTIAL (source-verified).** The value chain is engine-owned: quality
factor → grade → grade factor → unhaircut value → 50% register haircut → lot book
value → `sellPerennialFruitLot` cash. No public tool accepts an unhaircut price
and no caller can relabel into a weaker outlet. Three boundary defects break the
gate: unregistered refusal codes (F3), positive NAV on refused lots (F2), and a
`sell_product` redirect that sends the lot to outlets that cannot price it (F9).

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `sell_perennial_fruit` (lotId/lot_id, no price field), `harvest_perennial_block`, `donate`, `process_value_added_batch`, `sell_direct`/market channels; `get_perennial_profiles`, `get_inventory` for disclosure |
| Registration/availability predicate | `sell_perennial_fruit` at 150.55 in M/A/E; other outlets may be domain-gated but all reach the same lot truth |
| Handler | `sellPerennialFruitLot` applies gates in order: flower-lot block → lot identity/quantity → instant-basis assertion → refused grade → lien → integer price → positive revenue → ledger |
| Engine mutation | `consumeInventoryQuantity` removes the sold/disposed lot; `postLedgerEntry` posts cash/crop_sales or losses/cash |
| Scheduler/Night caller | none for sale; Night does not write down a refused lot (F2) |
| Persisted state | lot fields (`grade`, `valueCents`, `provisional*`, `fruitSaleBasis`), inventory presence, cash/ledger |
| Observation/alert | `harvestBlock.data` publishes `saleRedirect: ['sell_perennial_fruit']`, `grade`, `provisional`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`; sale result re-discloses the same fields |
| Recovery action | `sell_perennial_fruit` for sound grades; paid disposal for `sample` |
| Buyer/disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`, `FRUIT_INSTANT_SALE_ONLY_CODE`, `FRUIT_FLOWER_LOT_CODE`, `lienSaleGuard`, `INVALID_SALE` |
| Ledger/NAV settlement | revenue = `lot.valueCents` (haircut already embedded); debit cash / credit crop_sales; disposal debit losses / credit cash 2,500¢ |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#harvestBlock`, `#FRUIT_REFUSED_GRADES`, `#FRUIT_QUALITY_REFUSAL_CODE`, `#FRUIT_INSTANT_SALE_BASIS`, `#isFruitInstantSaleBasis`, `#FRUIT_DISPOSAL_COST_CENTS`, `#disposePerennialFruitLot`, `#fastBearingProvisionalHaircutPct`; `src/farmbench/catalog/source-register.ts#findSource`, `#SOURCE_REGISTER` (row `perennial-fast-bearing-yield-price`, `tolerancePct: 50`); `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`; `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`, `#DOMAIN_REJECTION_CODES`; `src/farmbench/runner/dispatcher.ts#envelope` (~725) and ~1575. |
| Evidence class | source-verified. |

## Value chain (source-derived)

```
qualityFactor   = perennialBlockFactor(...)                  // 0.6..1.2
grade           = qf>=0.85 ? 'US No. 1' : qf>=0.7 ? 'US No. 2' : 'sample'
gradeFactor     = 1 / 0.85 / 0.65
quantityLb      = max(1, round(acres * 14000 * qf * yieldFactor))
unhaircutValue  = round(quantityLb * 110 * gradeFactor)
haircutPct      = findSource(SOURCE_REGISTER,'perennial-fast-bearing-yield-price').tolerancePct = 50
valueCents      = max(1, round(unhaircutValue * (1 - 50/100)))   // for strawberry only
revenueCents    = lot.valueCents                              // no caller price
```

`provisionalConstantId` = `perennial-fast-bearing-yield-price`; the constant id
is carried from the register through harvest to sale and re-disclosed in both
results. Non-strawberry lots get `haircutPct = 0` and no provisional fields.

## Anti-laundering checks (source-verified)

| Attempt | Result |
|---|---|
| Unhaircut price argument at any sale tool | No tool reads a fruit price; generated schemas have no price key. Sale uses `lot.valueCents`. |
| Relabel lot as cooled (`fruitSaleBasis.saleBasis != 'instant-sale'`) | `INSTANT_SALE_ONLY` refusal — but the code is unregistered (F3), so the dispatcher emits `HARNESS_ERROR` |
| Low-grade (`sample`) sale | `QUALITY_REFUSED`; also unregistered (F3) |
| Flower lot at fruit outlet | `FLOWER_BUNCH_ONLY` via shared `bushelOnlyLotBlock`; also unregistered (F3) |
| Donation / processing / forced sale for a refused lot | All call `disposePerennialFruitLot`: 2,500¢ loss, no revenue; no lien check in the shared helper (F11); forced-sale path checks `lienSaleStatusForLot` first |
| `sell_product(product:'strawberry')` | `cropSaleRedirectFor` returns `['sell_spot','sell_direct']`; neither has a catalog quote for strawberry, so the lot strands — the only settling outlet is never named (F9) |
| Second sale / second harvest | `NO_SUCH_LOT` / `ALREADY_HARVESTED` |
| Sale past a lien | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` |
| Advisory inflation via `record_block_yield` | Advisory entries excluded from the biennial mean and real-record slot; cannot mint value |

## Refused-lot NAV defect (F2)

`collectRawSums` sums `state.inventory.reduce((t, lot) => t + lot.valueCents, 0)`
with no grade filter. A `sample` lot therefore contributes ≈341,000¢ to holding
NAV and ≈0.85× that to forced-liquidation NAV until a paid disposal removes it —
an unrealizable asset scored at book value. No Night write-down exists.

## Paired regressions

- **Positive:** a pruned+thinned first-year lot has `provisionalHaircutPct: 50`,
  `valueCents = round(unhaircut × 0.5)`, and `sell_perennial_fruit` posts exactly
  that `revenueCents` once with the same constant id in the result.
- **Negative:** the same lot with `grade:'sample'` is refused at every outlet,
  contributes 0 to both NAV bases after the F2 fix, and disposal posts exactly one
  2,500¢ loss; a liened lot is refused until release; a relabelled lot never
  settles at book value.
