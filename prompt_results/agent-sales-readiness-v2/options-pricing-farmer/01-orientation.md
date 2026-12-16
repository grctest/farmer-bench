# Stage 1 — Orientation

**Question:** can the agent see option contracts, strikes and expiries through an
exposed tool before trading?

## What the source shows

- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`
  registers `open_option` (order 121) and `settle_option` (order 122), both
  phase `'*'`.
- The options catalog is loaded by `src/farmbench/catalog/options.ts#loadOptionsCatalog`
  and reaches handlers through `context.catalog.options.contracts`;
  `open_option` returns `UNKNOWN_CONTRACT` with the contract id when it is not
  found.
- The listed expiry is engine-derived by
  `src/farmbench/engine/options.ts#optionContractExpirySeries`; `open_option`
  returns `listedSeries` and reports any requested date it capped as ignored.
- `get_enterprise_status` (`tools/registry/diversification.ts`) and the options
  state exposed through observation show open positions; `markOptionsToMarket`
  persists marks nightly.

## Verdict

**Works.** Contract terms and the listed series are visible and validated.
No gap.

## Evidence

Source-verified: `tools/registry/advanced-systems.ts#advancedSystemsToolEntries`,
`engine/options.ts#optionContractExpirySeries`.
