# Stage 3 — Fee bands

Question: are `CONTRACT_FEE_BANDS` actually charged to cash rather than quoted only?

## What works

- **source-verified** The roll fee is posted as a balanced `marketing` debit / `cash` credit entry
  (`advanced-systems.ts:1460-1490`), refused on insufficient cash with `enablingTool:
  borrow_operating_line`.
- **source-verified** The cancel spread and cancel fee are posted as separate balanced entries
  (`advanced-systems.ts:1790-1850`).
- **source-verified** Out-of-band caller fee overrides are ignored and reported
  (`ignoredFeeOverride`, `marketing-contracts.ts:1539-1555`, `:1607-1622`).

## What is broken

- **source-verified** In-band caller fee overrides are **accepted**: if the caller passes a
  `feeCentsPerUnit`/`cancelFeeCents` inside the band, it replaces the published default
  (`marketing-contracts.ts:1540-1555`, `:1608-1621`). An agent can therefore choose the cheapest fee
  the band allows rather than paying the published rate.

Fix: ignore every caller fee override (report it), and let only the calibrated default (or a
published tier) set the fee.
