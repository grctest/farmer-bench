# 6 Predation / pasture — Fully functional at source level (source-verified)

| Mechanism | Evidence |
|---|---|
| `manage_predation register/install/risk/hygiene/dispose/status/assign_guardian` | tools/registry/predation.ts:27 — installable electric_fence/night_penning/lighting/trap (trap only needs permit); guardian_dog NOT installable (buy+walk+assign_guardian); unregistered herds keep fox-raid legacy |
| Night predation | `advancePredationNight` (predation.ts:666) ← labor-system.ts:836 both Night paths; control permits/decay + mortality into herd state |
| Rotation | `checkRotation` (grazing.ts:361) rest <21d (`PADDOCK_REST_DAYS_REQUIRED:80`) blocks; `grazePaddock:221` residual <8cm (`RESIDUAL_MIN_CM:82`) overgrazed; live callers tools/registry/housing.ts:496,505,572,622 + intercropping.ts:324,351 |
| Stocking/mortality | `stockingDensityAuHa` (housing-grazing.ts:99), `overstockingMortalityUplift:131`; housing `checkHousingCapacity` (housing.ts:533) |
| Forage | `manage_forage budget/status` (forage seam, Night advanceForageNight labor-system:833); pasture assign via manage_pasture (stage 2) |
| Dead-stock duties | disposal compounding (stage 5) + predation dispose action; care-ledger neglected-herd detection (care.ts herdIsNeglected) |

Pasture recovery is stateful (restDays/residual persisted on paddock/field),
not helper-only: housing.ts handlers persist graze outcomes, Night passes
advance rest. Mortality/welfare effects flow through livestock tick
(advanceHerdForTick) — traced via lat + callers, not runtime-probed.
