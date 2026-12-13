# Gate 1 - Triggerable and reachable

Public work-order/scouting/maintenance/Night paths reach every skipped, delayed,
mistimed, wet/frozen and breakdown case for all three implements.

## Reachable (source-verified)

- **Catalog:** `stone_picker` (kind `stone_picker`, `stone_pick`, 75 hp, 2.4 m,
  3 ac/h), `mechanical_weeder` and `row_hoe` (kind `weeder`, `weed`, 75 hp,
  6.1 m), all tractor-mounted, 0-day lead, absent from `starting_fleet`.
- **Whole-field completion:** `applyFieldOperationCompletion`
  (`crop-operations.ts:2030-2088` stone pick; `:1661-1800` weed) applies
  saturation/temperature compaction, young-stand trample, tool decision,
  timing injury, resistance stamps and notices.
- **Zoned commit:** `applyZoneCompletion` -> `applyProportionalFieldEffect`
  (`scheduler/zone-commit.ts`, weed `:187-194`, stone_pick `:195-206`,
  mulch `:160-175`).
- **Field state:** `advanceWeedSeedbank`, `projectWeedSeedbank`,
  `weedStageFromSeedbank`, `rotationWeedPressure`, `weedManagementAlerts`.
- **Stone:** `initialStoneLoadForTexture` at opening (`scenario.ts:713`) and
  on acquired fields (`tools/registry/land-auctions.ts:73`); harvest dockage
  and stone-strike repair read the same load.
- **Wear/repair/fire/spill:** shared machinery paths.

## Gap

No calibration routine is published for `weeder` or `stone_picker` kinds, so
the upkeep path "calibrate depth/tine" is unreachable (F3).

## Verdict

Every failure class is reachable; calibration is refused with
`CALIBRATION_NOT_APPLICABLE`.
