# Stage 11 — Failure modes and recovery

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Failure | Class | Rejection / recovery | Source |
|---|---|---|---|
| Below 5 L reserve | source-verified | `FUEL_RESERVE_LOW` notice + `get_machinery_status.lowFuelReserve`; recover `refuel` | `machinery.ts#lowFuelReserveObservation:889`; `machinery-system.ts:921-948` |
| Overpriced elevator fill (+20¢/L) | source-verified | `source:'pump'` charges premium; recover by yard/bulk order | `machinery-logistics.ts:261-263`, `:336-434` |
| Unclaimed next-morning delivery | source-verified | `scheduled` item persists; `deliverDueFuel` claims on morning; day-365 order cannot be claimed in-horizon | `machinery-logistics.ts:497-503`; `machinery-system.ts:536-609` |
| Frozen stock water | source-verified | `GRAZING_ERRORS.WATER_FROZEN` for paddock rotation; herd `frozenFraction` readout; recover `heat_trough`/`thaw` | `grazing.ts:383-389`; `water-operations.ts:217`; `registry-livestock.ts:1148-1202` |
| Flooded pump/tank | source-verified | `protect_flood_assets`; damage notice `STRUCTURE_STORM_DAMAGE` -> `repair_structure` | `infrastructure.ts:540`; `infrastructure-assets.ts:411-424` |
| Double delivery claim | source-verified | `inventoryLotId` existence check + scheduled removal; `uniqueNoticeId` ids | `machinery-system.ts:560-565,597` |
| Double structure sale | source-verified | second sale returns `UNKNOWN_STRUCTURE` (record removed) | `structures.ts:81-86,164-166` |
| Invariant conservation | source-verified | `assertStateInvariants` checks non-negative safe-integer money/qty, unique ids, ledger cash == `finance.cashCents`; **no** diesel-litre conservation or delivery-cash-duplication invariant | `invariants.ts#assertStateInvariants:89`; `lat.md/invariants.md#invariant-hub:11` |
| Rejected operation leaves state unchanged | source-verified | handlers return original `state` directly on validation/cash/capacity failure | `machinery-logistics.ts:195-205,251-256,347-356,359-367`; `machinery-repair.ts:313-345` |

## Full trace

- **Public tool/action + exact schema.** `refuel`, `manage_water`, `manage_water_ops`, `protect_flood_assets`, `repair_structure`, `sell_structure`.
- **Registration / availability predicate.** See stages 2/7/10; no utility-specific availability predicate beyond livestock domain for watering.
- **Handler.** Named above; all return the unmodified `state` on rejection.
- **Engine mutation.** Only successful paths mutate; `applyEffects` posts balanced ledger atomically.
- **Scheduler / Night caller.** `deliverDueFuel` morning; `applyFloodAssetExposure` at Night; wear monthly.
- **Persisted state + invariants.** `assertStateInvariants` on every tick and snapshot read (`lat.md/simulation.md#farm-state-and-invariants`).
- **Observation / alert.** Specific codes exist for each guard; enabling tool names attached where the loop is wired.
- **Ledger / NAV settlement.** No cash posted on rejected paths; repair/delivery/sale post once.
- **Evidence class.** `source-verified`.

## Stage verdict

**Partially functional.** Rejection codes are specific and non-destructive for most guards, and double-claim/double-sale are structurally prevented. Missing: no dedicated invariant for diesel litres or delivery posting duplication, no engine-level frozen-water refusal in `standard`, and the caller-priced repair/thaw paths break the "recover at real cost" guarantee (`FTW-02`, `FTW-04`, `FTW-12`).
