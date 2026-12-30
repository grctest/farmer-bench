# Stage 11 — Ledger, NAV and settlement

**Stage verdict: Partially functional (source-verified).** Every tile payment
posts once to integer cents; the annual maintenance has no cash guard, and tile
capital is now correctly in NAV.

## Trace

| Item | Evidence |
|---|---|
| Tile install | one ledger entry debit `structures` / credit `cash` for `round(acres × 95,000)`; rejected installs post nothing | `field-work.ts:1590-1620` |
| Blowout repair | one ledger entry debit `structures` / credit `cash` for 8% of install; refusals (`NO_BLOWOUT`, `INSUFFICIENT_CASH`) post nothing | `infrastructure.ts:1160-1246` |
| Annual maintenance | debit `utilities` / credit `cash` on day 1 for `tile + waterway` maintenance, no cash guard | `automation.ts:402-438` |
| Irrigation | `applyIrrigateCompletion` posts `utilities`/`cash` once for electricity on pumped mm; denied/burst/zero-application paths post nothing; per-unit integer volumes (`irrigationVolumeLitres`, ML) | `water-rights.ts:1916-2085` |
| Water ops | `manage_water_ops` frost/trough/heater/pivot/winterise actions post their published prices; outlet/block actions cost 0 | `water-operations.ts:748-820`, `tools/registry/water-operations.ts` |
| Winterise | `winterise_irrigation` / `manage_water_ops action=winterise` books the order through `createWinteriseIrrigationWorkOrder`, which checks cash and posts `WINTERISATION_COST_CENTS` (6,000 ¢) at booking; `applyWinteriseCompletion` only stamps `winterisedYearIndex`/`winterisedDay` | `tools/registry-work-orders.ts:2684-2770`, `water-rights.ts:1232-1254` |
| Tile NAV | `fieldTileValueCents` = `installCostPerAcre × acres × condition × (effective/design)`, included inside `structures` in `collectRawSums` | `scoring.ts:823-845, 883-895, 1049` |
| Water rights NAV | `waterRightCapitalCents` in NAV | `scoring.ts:417, 917` |
| Invariants | `assertDrainageState` registered and run at every phase boundary | `state/invariants.ts:153` |

## Findings

- **F-05 (Medium)** — the annual drainage maintenance ledger posting is
  unconditional: `advanceDrainageNight` posts `annualMaintenanceCents` even when
  `state.finance.cashCents` is lower, driving cash negative with no
  uncovered-obligation record (TD-04). All other tile-affecting charges
  (`install_tile`, `repair_tile`) do check cash.
- **F-04 (Medium)** — see stage 5: inspection stamps are not moved.
