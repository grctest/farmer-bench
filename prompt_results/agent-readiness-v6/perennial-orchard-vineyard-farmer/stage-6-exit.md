# Stage 6 - Exit

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tool: `remove_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:434-456`).
Engine: `#removeBlock` (1339-1467).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry, phase `M/A/E` | tools `436-455` | source-verified |
| Reachable | Pass | block required (`NO_PERENNIAL_BLOCK`); the NAV structure must exist (`UNKNOWN_STRUCTURE`), so a zero posting is never attempted | `perennial-blocks.ts:1344-1364` | source-verified |
| Reachable | Pass | a pledged structure is refused (`SALE_REQUIRES_LIEN_RELEASE`, enabling `pay_off_lien`) | `perennial-blocks.ts:1365-1382` | source-verified |
| Effective | Pass | field is released (block removed), a bounded field-history row is appended with disease pressure, and `lastPerennialRemovalYearIndex` is stamped so the field cannot re-establish and re-harvest in the same year | `perennial-blocks.ts:1401-1421`; establishment guard 419-424 | source-verified |
| Effective | Pass | salvage = structure resale value (already NAV-carried), posted as `cash` debit / `equipment` credit; no cash is minted above the removed basis | `perennial-blocks.ts:1383-1442` | source-verified |
| Effective | Pass | a harvest in the establishment year zeroes the salvage (`sameYearRemovalChargeCents`), so establish/harvest/remove is not a repeatable free option | `perennial-blocks.ts:1387-1396,1462` | source-verified |
| Effective | Pass | the structure is removed from `structures[]`, so no residual NAV remains | `perennial-blocks.ts:1449-1451` | source-verified |
| Observable | Pass | returns salvage cents, basis `structure-resale`, the same-year charge, the removed structure id and removed disease pct | `perennial-blocks.ts:1457-1465` | source-verified |
| Repeatable | Pass | after removal the field can carry a new block in a later year (or the same year only if nothing was harvested/removed before - the removal stamp blocks the same year), with a new field-history row feeding replant pressure | `perennial-blocks.ts:419-424,1405-1421` | source-verified |
| Recoverable | Pass | refusals occur before ledger or structure mutation | `perennial-blocks.ts:1344-1382` | source-verified |

## Notes

- Removal is a genuine capital exit inside the season: an established block
  that is never harvested can be removed for its full carried resale, so the
  establishment capital is recoverable (minus paid care).
- The same-year harvested case is the one where salvage is charged back, which
  closes the establish/harvest/remove loop.
- No removal was executed.
