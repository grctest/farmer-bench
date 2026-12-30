# 06 — Wiring

Inspect `crop-completion-harvest.ts` wiring (reached from `crop-completion.ts`); are the stone
and rock helpers called at harvest, not just exported?

**Verdict: PASS — both helpers are live at harvest.** They are not dead exports: the whole-field
path calls both helpers inside `applyHarvestCompletion`, reached from
`applyCropWorkOrderCompletion`; the zoned default path calls the same helpers from
`settleZonedHarvest` / `settleZonedRockIngestion`.

## Live caller chains

1. **Whole-field harvest**
   - `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (1743) →
     `applyHarvestCompletion` (crop-completion.ts:1838) →
     `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (666).
   - `stoneBruiseDockagePct` (imported at crop-completion-harvest.ts:121) is called at
     crop-completion-harvest.ts:998;
     `soilGradingQualityFactor` at 1001; `stoneDamageProbability` at 576;
     `rockIngestionOutcome` at 1137; `applyHarvestDowntime` at 1150;
     ledger postings at 630–649 and 575–628.
   - Entry points that reach it: the scheduler tick (`scheduler/index.ts:2706`), the contractor
     hire path (`tools/registry/machinery/hire-contractor.ts:1187`), `coop-system.ts:1082` and
     `custom-job-market.ts:309`.
2. **Zoned harvest (the seed-1 default)**
   - `crop-completion.ts` routes a zoned harvest work order through the per-zone commit
     (`crop-zone-commit.ts#applyZoneDECommit`).
   - `settleZonedHarvest` calls `stoneBruiseDockagePct` / `stoneDockageSensitivityForCrop`
     (crop-zone-commit.ts:450–457) and `rockIngestionOutcome` (458–468);
     `settleZonedRockIngestion` posts the repairs (995–1080).
3. **Observation / status readers**
   - `observe-views.ts:5315-5340` (observation), `observe-alerts.ts:1824-1852` (stone alert),
     `observe-views.ts:1692-1706` (lot stone dockage), `scoring.ts:637` (`1 - load/3 * 0.15` NAV stone bucket),
     `tools/registry/observability.ts:673` (`get_field_status` stoneLoad).
4. **Refusal / gate helpers**
   - `registry-work-orders.ts:978-986` — `stone_pick` refused below crop ceiling
     (`BELOW_STONE_CEILING`).
   - `crop-operations.ts:2088-2130` — `stone_pick` completion lowers `stoneLoad` by 1
     (and advances compaction on wet/frozen ground).
   - `scheduler/zone-commit.ts:186-193` — zoned `stone_pick` decrement.

## Runtime evidence (seed 1)

- `stone_pick` on the STONY field via `start_work_order` + `activate_work_order` returned
  `code: "OK"`, completed, and the field dropped `stoneLoad: 2 → 1`.
- The subsequent harvest on the picked field produced 4,924 cwt per zone vs 4,609 cwt unpicked
  — the decrement reads through to the settlement dockage.
- Zoned harvest of a field with `stoneLoad = 2` produced the repair posting and the quantity dock,
  proving `settleZonedHarvest` → `settleZonedRockIngestion` are wired.

## Notes / residual gaps (not dead code, but mis-wired)

- The zoned wiring computes `stoneDockage` but does not feed it to the value factor
  (stage 02/03) and re-posts the rock repair per zone (stage 04).
- `rockIngestionOutcome` is called for non-combine root lifters (stage 04).
- `stone_pick`'s ceiling gate reads `field.cropStand?.cropId` (registry-work-orders.ts:979) which
  is undefined on zoned fields, so the gate uses the default ceiling 1 instead of potato's 0.

## Recommendation

Keep the helper wiring; fix the three settlement seams above. Add a source-level guard test that
asserts `settleZonedHarvest` and `applyHarvestCompletion` both multiply the lot value factor by
`soilGradingQualityFactor(... stoneLoad ...)` and both call `applyHarvestDowntime` with a
non-null machine id.
