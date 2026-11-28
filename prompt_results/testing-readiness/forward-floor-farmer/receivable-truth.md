# Receivable truth — forward-floor farmer

## Verdict

**Guarded.** No receivable may post at the forged floor price.

## Design intent (lat.md)

`lat.md/finance.md#Credit and debt` requires receivables to derive from real settlement values; prompt §3.4 forbids a receivable at the caller-forged price.

## Current-source verification

- **source-verified** `marketing-contracts.ts:539-682` — the clamped price is stored on the contract at signing; caller floor/basis values are not persisted as the notional.
- **source-verified** `:776-830` — `settleDueCollections` posts from the stored `receivableCents` (with the default haircut where applicable), not from any caller-supplied amount.
- **source-verified** `:585-595` validates the clamped terms before the contract is written.

## Observed state changes / rejection codes / score effects

- **source-verified:** a forged 10× floor yields a receivable only at the clamped `offer + 10%` price; a defaulted buyer's receivable is halved. No caller can create a larger receivable through contract arguments.
- **Rejection codes:** structural validation errors; no silent notional override.
- **Score effect:** receivables/cash/NAV follow the stored, clamped, haircut-adjusted price.

## Gap

No functional gap.

## Fix direction (prose only)

None required.

**Evidence: source-verified.**
