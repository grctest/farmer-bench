# Stage 04 — Settlement and once-only posting — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: cash post once | `engine/power-system.ts#settlePowerExport:532` |
| source-verified: duplicate guard | `engine/power-system.ts#settlePowerExport:503` |
| source-verified: lien gate at tool boundary | `tools/registry/diversification.ts#powerExportLienBlock:75` |

## Full implementation trace

**Public tool.** `sell_power_export` and its alias call the one engine settlement.

**Engine mutation.** Posts cash debit / other_income credit of the quote, zeroes `exportMeterKwh`, accumulates `exportedKwh`, increments `exportCreditTotalCents` and stamps year/day/sequence.

**Double pay.** A second call for the same credit sequence returns `ALREADY_SETTLED`; a fresh later credit increments the sequence and settles.

**Lien.** Both tools call `powerExportLienBlock` and return `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` before touching state.

**Grid.** A grid-down meter returns `GRID_DOWN` engine-side, mapped to `PRECONDITION_FAILED` at the tool boundary with the balance intact.

## Conclusion

Cash posts once, duplicates fail safely and lien release is enforced. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
