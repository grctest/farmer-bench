# Stage 6 - Exit

Verdict: **Fully functional**.

Goal: `remove_perennial_block` releases the field, removes the structure, books salvage on the ledger basis, and a repeat establishment avoids duplicate IDs or residual NAV.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `remove_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:508`) | source-verified |
| Engine | `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:1325`) | source-verified |
| Guards | `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `UNKNOWN_STRUCTURE` (`:1331-1348`) | source-verified |
| Lien | structure treated as collateral; `SALE_REQUIRES_LIEN_RELEASE` before cash-out (`:1351-1360`) | source-verified |
| Salvage | tracks the NAV actually carried (structure resale basis) so no double recovery (`:1369`) | source-verified |
| Field release | block record removed, field becomes plantable again | source-verified |
| Re-establish | fresh block/structure ids; the removed structure no longer exists | source-verified |

## Gate Results

All applicable gates pass: lien-guarded, salvage consistent with NAV, no residual block.

No findings at this stage.
