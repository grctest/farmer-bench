# Stage 9 — NAV, value and removal

**Result: partially functional (PC-02 / CH-06). Gates:** Exposed ✓ ·
Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled/durable ✓ ·
Repeatable partial (NAV and exit cash do not reconcile after wear).

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Value formula | `perennialBlockValueCents = max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`; cherry 2,000,000¢/ac | source-verified | pass |
| Structure contributes to NAV | `scoring.ts#computeNav` reduces `state.structures` through `structureNavBasisCents` into the `structures` bucket; `NAV_BUCKET_BASES.structures = 'basis'` | source-verified | pass |
| Nightly wear stamps a full-condition basis | `structure-wear-night.ts#structuresWearNight` maps every structure through `machinery.ts#applyStructureConditionWrite`, which sets `resaleValueCents = basis × condition/100` and `fullResaleValueCents = basis` (`assetFullConditionValueCents`) | source-verified | pass |
| NAV uses undepreciated basis after wear | `scoring.ts#structureNavBasisCents` returns `fullResaleValueCents` when stamped; `structureWriteDownCents` records the resale-full gap as a condition write-down | source-verified | pass |
| Removal credits only condition-scaled resale | `removeBlock`: `carriedSalvageCents = max(0, structure.resaleValueCents)`; `salvageBasis: 'structure-resale'`; `navBasisCents` and `removalHaircutCents` are disclosed but not credited | source-verified | fail (PC-02) |
| Removal removes exactly that structure, credits once | filter `structures` by `blockStructureId(fieldId)`; single `cash`/`equipment` posting when salvage > 0 | source-verified | pass |
| Lien and same-year-harvest guards | `lienSaleGuard(..., structureId)` → `SALE_REQUIRES_LIEN_RELEASE`; `sameYearRemovalChargeCents` zeroes salvage when established and harvested the same year | source-verified | pass |
| Documentation defect (age-based salvage) is resolved | `removeBlock` has no age term; tool description says "no age adjustment" and credits resale; no `lat.md/` file claims age-based salvage | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `remove_perennial_block` (order 150.7, phase
  `M/A/E`, `fieldId`/`field_id`, `dry_run`, required field-id alternative);
  `get_perennial_status` (150.8) reports `salvageValueCents` from the structure's
  `resaleValueCents`, `establishmentCostCents`, and the payback warning.
- **Registration and availability:** single entries in
  `#perennialBlockToolEntries`; no placeholder/prerequisite.
  `tools/registry/structures.ts#structureInUse` refuses a generic
  `sell_structure` on a block structure with enabling tool
  `remove_perennial_block`, so NAV cannot be realized through the structure
  outlet.
- **Handler:** remove invoke applies `perennialCapacityGate(state,'remove')`,
  calls `removeBlock`, charges owner hours on success, forwards engine codes.
- **Engine mutation:** `removeBlock` resolves the structure, applies lien and
  same-year guards, computes `salvageValueCents`, removes `perennialBlock` from
  the field, appends a bounded four-year `fieldHistory` row with the removed
  disease pressure, stamps `lastPerennialRemovalYearIndex`, filters out the
  structure, posts one ledger pair when salvage > 0, and recomputes cash. The
  returned `data` discloses `navBasisCents`, `removalHaircutCents`,
  `salvageBasis` and `removedStructureId`.
- **Scheduler / Night caller:** `structuresWearNight` runs on nights where
  `day % 30 === 0` and is the caller that makes NAV basis diverge from removal
  salvage; `events.ts:1189` also writes structure condition on storm events.
- **Persisted state and invariants:** removal persists the field history row,
  removal-year stamp, filtered structures, ledger and cash; structure
  condition/resale/basis are checked by the structure invariants and scored by
  `computeNav`; `invariants-extra.ts:530-546` validates the block before removal.
- **Observation / alert:** `get_perennial_status` reports salvage and
  establishment cost separately (`costVsRealizableValue`,
  `realizableValueMinusEstablishmentCostCents`) to avoid making a worn structure
  look profitable; `scoring.ts#NAV_BUCKET_BASES` labels structures as `basis`.
- **Ledger / NAV settlement:** establishment posts `equipment`/`cash`; removal
  posts `cash`/`equipment` for salvage only; NAV counts the structure at
  `structureNavBasisCents` in both holding and forced bases (with the published
  haircut in forced liquidation).
- **Exact source symbols:** `perennial-blocks.ts#perennialBlockValueCents`,
  `#blockStructureId`, `#removeBlock`, `#establishBlock`;
  `scoring.ts#computeNav`, `#structureNavBasisCents`,
  `#structureWriteDownCents`; `finance/structure-wear-night.ts#structuresWearNight`;
  `machinery.ts#applyStructureConditionWrite`, `#assetFullConditionValueCents`;
  `lender.ts#lienSaleGuard`.

## Finding PC-02 / CH-06 (High) — NAV/resale basis split

Stated plainly: after the first monthly wear stamp, `computeNav` reflects the
undepreciated establishment basis while `removeBlock` pays only the worn
resale. The gap is disclosed (`removalHaircutCents`) but not corrected, so NAV
overstates the cherry block's realizable capital. Exact fix and regression
scenarios in [findings-and-fixes.md](findings-and-fixes.md). This is the tracked
CH-06 caveat and remains open.
