# Stage 9 — NAV, value and removal

## Scope

Verify `perennialBlockValueCents = max(1, round(acres ×
establishmentCostCentsPerAcre × costFactor))`, that the block structure
contributes to `computeNav` undepreciated, and that `removeBlock` removes
exactly that structure and credits `salvageValueCents` once. Flag the
documented-but-false claim that salvage is age-based: source has no age term,
so the audit must call this a documentation defect if confirmed.

**Verdict: pass.** The block value is state-derived, the structure is carried
and credited once, and removal is single-posting. **No age-based salvage claim
exists in the current tree** — the tool description explicitly says "no age
adjustment" and the source has no age term, so there is no documentation defect
to flag in this pass (historical-only). Two Low findings remain: the basis
reported in the removal preview versus what `computeNav` actually carries
(F-05), and the par refund on same-year establish → remove (F-04).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `perennialBlockValueCents` formula | pass | source-verified | `perennial-blocks.ts:278-290` — `max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`; `costFactor` from `TRAINING_SYSTEM_FACTORS` with 1 fallback |
| Structure id and fields | pass | source-verified | `blockStructureId` `:273-275` → `PERENNIAL-${fieldId}`; `establishBlock` `:480-487` writes `condition: 100`, `capacity` = rounded acres, `resaleValueCents` = block value |
| Structure enters `computeNav` undepreciated | pass | source-verified | `scoring.ts:884-895` sums `structureNavBasisCents` (`:455-462`: `fullResaleValueCents ?? resaleValueCents`); for a block with no stamped full basis that is the recorded establishment value; `structureWriteDownCents` (`:464-485`) returns 0 for `condition > 0` without a full basis, so the block is undepreciated |
| Reference to `computeNav` | pass | source-verified | `scoring.ts:1130-1146` `navCore`/`computeNav`; the block structure is in the `structures` bucket (`:947`) |
| `removeBlock` refuses unknown field / no block | pass | source-verified | `perennial-blocks.ts:1324-1335` `UNKNOWN_FIELD` / `NO_PERENNIAL_BLOCK`; unknown profile `UNKNOWN_PRODUCT` |
| Missing structure refused (no zero ledger throw) | pass | source-verified | `:1337-1347` `UNKNOWN_STRUCTURE` with `{fieldId, structureId}` |
| Lien gate on structure | pass | source-verified | `:1349-1363` `lienSaleGuard(programsState.applications, structureId)` → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` |
| Salvage = carried resale, credited once | pass | source-verified | `:1368-1375` `carriedSalvageCents = max(0, structure.resaleValueCents)`; `:1385-1389` same-year removal charge; one `postLedgerEntry` at `:1415-1433`, `cash` debit / `equipment` credit; `:1435-1444` removes the structure and updates cash |
| No double credit / no second writer | pass | source-verified | `removeBlock` is the only `equipment`-credit writer for a block; the structure is filtered from `state.structures` in the same return (`:1441-1443`) |
| Removal creates refund/replant instead of a free mint | pass | source-verified | establishment debits `equipment` (60,000,000 for a 40-acre open_center peach block), removal credits the same `equipment`; no cash gain beyond what was paid |
| Removal blocks re-establishment in the same year | pass | source-verified | `:1402-1410` stamps `lastPerennialRemovalYearIndex`; `establishBlock` refuses on the same year (`:413-420`) |
| Field history row for the replant producer | pass | source-verified | `:1391-1410` appends `{cropId, yearIndex, yieldPerAcre: 0, diseasePressurePct}` bounded to 4 |
| Salvage age-based claim | **not present (historical only)** | source-verified | grep of `lat.md/`, `src/`, root docs for age+salvage found no claim; the tool description at `registry/perennial-blocks.ts:540` says "(no age adjustment)"; the code has no age term in `removeBlock` |
| `navBasisCents` matches the NAV actually carried | **fail (F-05, Low)** | source-verified | `removeBlock` `:1373-1378` and `perennialBlockRemovalPreview` `:1804-1810` use `fullResaleValueCents ?? resaleValueCents` as "navBasis", while `computeNav` carries `full − conditionWriteDown = resale`; on a storm-damaged block the reported `removalHaircutCents` overstates the haircut relative to NAV |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `remove_perennial_block` (order 150.7, `field_work`, phase `M/A/E`); value/NAV reads via `get_nav_breakdown` (`order 6.6`) |
| Schema | Closed hand-written schema requiring `fieldId|field_id`, plus `dry_run` |
| Availability predicate | phase `M`/`A`/`E`; `perennialCapacityGate(state, 'remove')` (2 owner hours) |
| Handler | `registry/perennial-blocks.ts:535-580` |
| Engine mutation | `removeBlock` (`perennial-blocks.ts:1324-1462`) |
| Scheduler / Night caller | none (synchronous) |
| Persisted state | `fields[].perennialBlock` removed, `lastPerennialRemovalYearIndex`, `fieldHistory`; `structures[]` filtered; `ledger`; `finance.cashCents`; `wellbeing.workedHoursToday` |
| Observation / alert | `perennialBlockView.removal` (`perennialBlockRemovalPreview`) publishes `structureId`, `salvageValueCents`, `salvageBasis: 'structure-resale'`, `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents` |
| Ledger / NAV settlement | one `cash` debit / `equipment` credit `salvageValueCents`; the structure leaves the `structures` NAV bucket in the same write |
| Key symbols | `perennialBlockValueCents`, `blockStructureId`, `removeBlock`, `perennialBlockRemovalPreview` |

## Notes

- `sell_structure` refuses to sell a live block's structure:
  `tools/registry/structures.ts:60-80` `structureInUse` returns
  `enablingTool: remove_perennial_block`, so `removeBlock` is the only capital
  exit.
- F-04: `sameYearRemovalChargeCents` only fires when a harvest occurred in the
  establishment year; a three-year-bearing peach crop can never harvest in its
  establishment year, so establish → remove in the same year refunds 100% of
  the cost. It cannot profit (no fruit, no gain), but it is a free unwind; see
  `findings-and-fixes.md`.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
