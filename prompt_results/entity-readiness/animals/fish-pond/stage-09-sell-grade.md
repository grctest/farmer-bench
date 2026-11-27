# Stage 9 — Sell by grade and unsellable fish

**Verdict: Mostly functional.** Sale consumes persisted lot grade/value; no override; dead fish refused. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `sellFish(quantityLb)` consumes lots FIFO | `src/farmbench/engine/animal-enterprises.ts:973-1066` | source-verified |
| Grade multiplier from lot grade, catalog price | `animal-enterprises.ts:1018-1034` | source-verified |
| `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY` | `animal-enterprises.ts:985-1001` | source-verified |
| `assertStateInvariants` prevents double sale | `state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** `sell_fish(quantityLb)` — no lot id, grade, weight or price argument accepted.
- **Handler.** Rejects non-integer/≤0 quantity, negative/zero or `grade:'dead'` lots, quantity>available; iterates lots, computes `gradedQuoteCents = catalog price × lot multiplier`, settles via `settledLotPriceCents`, removes/deducts lots, posts `cash`/`livestock_sales` once.
- **Night caller.** Night settlement consumes persisted lots.
- **State + invariants.** Inventory decremented; non-negative stock.
- **Observation / alert.** Specific rejection codes with enabling tool.
- **Ledger / NAV.** Cash posted once; no double sale of same lot at source.
- **Exact source symbols.** `sellFish` `animal-enterprises.ts:973`; `fishProvisionalPrice` `:73`; `FISH_GRADE_MULTIPLIER` `:101`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Low-grade fish sell at the 0.85 multiplier, not zero; no cash mint for unsellable/dead fish. Pass.
- No buyer can override grade or price. Pass.
