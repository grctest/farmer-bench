# Gate 4 — Propagating (strawberry)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- NAV structure: block capital stays on `PERENNIAL-<fieldId>` (`perennialBlockValueCents`, `src/farmbench/engine/perennial-blocks.ts:279`).
- Owner-hour/labour cap: paid actions charge `PERENNIAL_OWNER_HOURS` (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`).
- Disease carry-over: `recordBlockDiseasePressure` (790) persists pressure; `orchardReplantSuccessorPressure` (819) applies at establishment (caller 442). **No in-season spread path** between blocks.
- Lien: `lienSaleGuard` gates fruit sale (`sellPerennialFruitLot:1182-1185`).
- Following crop: removal releases the field with field history retained.

Evidence: source-verified.
