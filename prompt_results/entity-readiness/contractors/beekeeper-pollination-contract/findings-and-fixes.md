# Findings and fixes - `neighbour-apiary`, `manage_bees`

## BEE-A1 - Pollination offers are not an exported engine symbol (Low)

- Evidence: `pollinationOffers` is private to `src/farmbench/tools/livestock/registry-apiary-contracts.ts:59`; only the tool can price an offer, so an external caller (or a read model) cannot reproduce the quote.
- Fix: Export the pricing helper or publish the quote in the status payload with its inputs.
- Positive regression: The status shows the same fee the accept path charges.
- Negative regression: An unknown offer id is refused without cash movement.
