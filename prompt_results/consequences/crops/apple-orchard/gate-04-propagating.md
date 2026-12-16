# Gate 4 — Propagating (apple)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- NAV structure: block capital is carried as `PERENNIAL-<fieldId>`, so care failures reduce the lot but the structure remains a NAV asset (`perennialBlockValueCents`, `src/farmbench/engine/perennial-blocks.ts:279`).
- Owner-hour/labour capacity: all paid actions charge `PERENNIAL_OWNER_HOURS` (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`) against the daily cap, coupling blocks to each other.
- Disease carry-over: `recordBlockDiseasePressure` (790) persists pressure, and `orchardReplantSuccessorPressure` (819) scales orchard-replant rotation pressure at establishment (caller `establishBlock:442`). **There is no in-season spread path between blocks**; this is the remaining gap.
- Fruit lots: lien holders gate sale (`lienSaleGuard`, used in `sellPerennialFruitLot:1182`), so a pledged lot cannot be laundered.
- Following crop: a removed block releases the field, and field history remains.

Evidence: source-verified.
