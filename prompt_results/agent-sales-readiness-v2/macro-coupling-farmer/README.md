# Macro-coupling farmer — audit index

Prompt: `prompts/sales-prompts/06-macro-coupling-farmer.md` (§§1–6).
Evidence: **source-verified** only. **No runtime re-probe** (operator override
beats the prompt's `--seed 1` probe instruction); no tests/scripts/providers.
`README.md`'s scripted baseline is historical/committed-artifact context, not
coupling evidence.

## Verdict (separate axes)

- **Technical: PARTIAL PASS.** The commodity leg is live end-to-end (corn
  deviation → beta → order, quote and diesel prices, real cash). The energy
  leg — the prompt's named suspect seam — is **confirmed dead**: the
  parameter exists but no live caller passes a non-zero value and no energy
  price series exists in state.
- **Economic: PARTIAL / DISTORTED.** A corn rally genuinely raises next
  input quotes (fertilizer most), so margin-aware sale timing is real. But
  diesel/chemical/fertilizer energy exposure (betas .6/.15/.25) never fires,
  and every index loads on the same corn reference, so "macro-aware" reduces
  to "corn-aware".

## Common trace

Registry (`tools/registry.ts`) → schema (`input-schema-fallbacks.ts` price-key
filter; `validateToolArgs`) → phase availability → handler (`order_input`,
`get_input_market`, refuel tools) → engine quote (`placeInputOrder`,
`inputMarketQuote`, `dieselQuoteCentsPerL`) → Night (evening market close in
`createMarketSystem`; morning input delivery) → observation
(`get_market_prices`, `sales` slices, fuel view) → ledger
(prepaid/cash/inventory) → NAV → buyer standing (supplier standing on orders;
buyer standing on sales) → invariants. See supply-shock README for the shared
chain detail; this folder cites only macro-specific links.

## Documents (prompt §3 stages 1–8)

1. `01-orientation.md` — commodity + input quotes together
2. `02-beta-table.md` — `MACRO_COUPLING_BETAS`, energy leg zero
3. `03-reference-move.md` — `commodityReferenceMovePct`
4. `04-adjusted-quote.md` — `macroAdjustedUnitPriceCents` callers
5. `05-calibration.md` — `FSA_CALIBRATED_REFERENCE_CENTS` (disconnected)
6. `06-live-wiring.md` — season-long caller map
7. `07-caller-price-rejection.md` — caller macro price vs engine quote
8. `08-settlement-and-evidence.md` — where adjusted cost lands

`findings-and-fixes.md` — severity-ranked, exact file/symbol fixes, proposed
± regressions with live-caller chains.

Lat read (§1): `enterprise-economics.md`, `catalog-domains.md`, `validity.md`,
plus `events-markets.md`, `marketing-channels.md` (quote derivation),
`machinery-labor.md` (Inputs and upkeep), and project `README.md`.
