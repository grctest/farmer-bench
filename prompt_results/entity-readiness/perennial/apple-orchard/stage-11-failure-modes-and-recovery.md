# Stage 11 — Failure modes and recovery — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Mode | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Non-empty field | `FIELD_OCCUPIED` before any ledger post (`engine/perennial-blocks.ts:233-242`). | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` before mutation (`:244-246`). | source-verified |
| Out-of-window / repeated work | `PRECONDITION_FAILED` for prune/thin windows and once-per-year guards (`:309-314,354-359`). | source-verified |
| NOT_BEARING / low grade | `NOT_BEARING` before lot mint; low grade reduces value ×0.65 rather than rejecting (`:477,502-509`). | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE`; lot and cash unchanged (`:586-589`). | source-verified |
| Stale structure | `removeBlock` filters exact `PERENNIAL-<fieldId>` (`:694-696`). | source-verified |
| Caller-forged score | Registry rejects non-finite/<0/>1 (`:407-418`); engine clamps persist (`:453`) — P-01/P-02 fixed. | source-verified |
| Rollback | All rejections return original `state`; no posting before validation. | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#establishBlock`, `#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure modes and recovery**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
