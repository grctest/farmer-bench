# Stage 9 — NAV, value and removal

## Scope

Verify `perennialBlockValueCents = max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`,
that the block structure contributes to `computeNav` undepreciated, and that
`removeBlock` removes exactly that structure and credits `salvageValueCents`
once. Also test the prompt's suspicion that documentation falsely claims
age-based salvage.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| `perennialBlockValueCents` formula | pass | source-verified | `perennial-blocks.ts:278-292` |
| Structure created with that resale at establishment | pass | source-verified | `establishBlock` 487-496 |
| NAV includes the structure at its recorded basis | pass | source-verified | `scoring.ts:885-895` (`structureNavBasisCents` = `fullResaleValueCents ?? resaleValueCents`) |
| NAV write-down after wear equals the recorded resale | pass | source-verified | `scoring.ts:469-486` (`resale - full`), applied at 1034-1052; net = `resaleValueCents` |
| NAV/removal convergence after night wear | pass (caveat does not reproduce) | source-verified | `structure-wear-night.ts:19-39` → `applyStructureConditionWrite` (`machinery.ts:527-541`); `removeBlock` credits `structure.resaleValueCents` (1374-1414) |
| `removeBlock` removes exactly `PERENNIAL-<fieldId>` | pass | source-verified | `removeBlock` 1360-1419 (`structures.filter(id !== structureId)`), `blockStructureId` (273) |
| Salvage credited once | pass | source-verified | one `postLedgerEntry` (1395-1411) → `cash` debit / `equipment` credit; no second writer |
| Pledged structure refused | pass | source-verified | 1384-1394 `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` |
| Missing structure refused without a throw | pass | source-verified | 1377-1383 `UNKNOWN_STRUCTURE` |
| Same-year harvest+removal haircut blocks a free option | pass | source-verified | 1399-1408 (`sameYearRemovalChargeCents = carriedSalvageCents`) |
| Age is NOT a salvage input | pass | source-verified | `removeBlock` has no age term; description states “no age adjustment” (`perennial-blocks.ts:537-540`); no lat.md text claims otherwise |
| `sale`/`sell_structure` cannot strip the block's asset | pass | source-verified | `tools/registry/structures.ts:59-78` `structureInUse` blocks a live block → `remove_perennial_block` |
| Removal after harvest cannot duplicate a lot | pass | source-verified | `lastPerennialHarvestYearIndex` guard in `harvestBlock`; `lastPerennialRemovalYearIndex` guards re-establish (stage 2) |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `remove_perennial_block` (`tools/registry/perennial-blocks.ts:535-580`), phase `M/A/E`, required `fieldId|field_id`. |
| Registration | order 150.7; `REQUIRED_TOOL_ARGS` `remove_perennial_block: [['fieldId','field_id']]` (`tools/registry.ts:612`). |
| Availability predicate | phase `M/A/E`; owner-hour gate `remove = 2`. |
| Handler | reads `fieldId`, gates owner hours, calls `removeBlock`, returns `salvageValueCents`, `salvageBasis`, `navBasisCents`, `removalHaircutCents` and charges owner hours. |
| Engine mutation | strips `perennialBlock` from the field, appends a bounded `fieldHistory` row with persisted disease pressure, sets `lastPerennialRemovalYearIndex`, filters the structure, posts the salvage ledger entry, updates `finance.cashCents`. |
| Scheduler / Night | Structure wear (`finance/structure-wear-night.ts`) is the only writer that changes the structure's basis; there is no age depreciation. |
| Persisted state + invariants | `structures[]` filtered, `fields[].perennialBlock` removed, `fieldHistory` bounded to 4. No dedicated invariant asserts block↔structure pairing (F-2). |
| Observation / alert | `perennialBlockRemovalPreview` (1791-1822) pre-computes the same salvage/haircut for the block card; `perennialBlockAlerts` disease alert points to `remove_perennial_block`. |
| Ledger / NAV settlement | `cash` debit / `equipment` credit equal to `salvageValueCents`; the structure leaves the `structures` NAV bucket in the same write. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#removeBlock`, `#perennialBlockValueCents`, `#blockStructureId`, `#perennialBlockRemovalPreview`; `src/farmbench/engine/scoring.ts` (`structureNavBasisCents`, `structureWriteDownCents`, `computeNav`). |
| Evidence class | source-verified |

## Salvage documentation check (source-verified)

The prompt asked to flag a documented-but-false age-based salvage claim. In the
current tree:

- `removeBlock` contains **no** age term (`perennial-blocks.ts:1324-1460`).
- The `remove_perennial_block` description states salvage is the “current
  structure resale value as cash (no age adjustment)” (`perennial-blocks.ts:537-540`).
- No `lat.md` text claims age-based salvage (grep for `salvage`/`age` yields none).

So the suspected documentation defect is **not present** in this source; there is
no false age-based claim to fix.

## NAV-basis vs resale caveat check (source-verified)

The prompt's current-implementation note flags a remaining “NAV basis / resale
mismatch in `scoring.ts` vs `perennial-blocks.ts#removeBlock`”. At the `grape`
block level this does **not** reproduce:

- Before any wear, NAV values the structure at `resaleValueCents`
  (`structureNavBasisCents` fallback), and `removeBlock` credits the same.
- After wear, `applyStructureConditionWrite` stamps `fullResaleValueCents = basis`
  and `resaleValueCents = basis × condition/100`; `computeNav` prices `full`
  plus the `structureConditionCents` write-down (= −(full − resale)), so the
  net NAV equals `resaleValueCents` — the exact salvage `removeBlock` credits.
- `perennialBlockRemovalPreview` and the removal payload disclose
  `navBasisCents` and `removalHaircutCents` separately, so the gross/net
  distinction is visible to the agent.

## Verdict

**Fully functional** (source-verified). Finding logged: F-2 (no block ↔ structure
invariant).

## Arithmetic (source-verified)

`grape` at 1 acre, `open_center`: structure `resaleValueCents = 2,200,000 ¢`,
condition 100. After 12 monthly wear steps (`condition 99.5, 99.0, … 94.0`),
`resaleValueCents = round(2,200,000 × 94)/100 = 2,068,000 ¢`; removal credits
`2,068,000 ¢` and reports `navBasisCents: 2,200,000`,
`removalHaircutCents: 132,000`.
