# Stage 6 - Predation/pasture

Verdict: **Fully functional**.

Goal: predator controls, pasture rotation, stocking density, dead-stock duties and live mortality/welfare effects.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Predation tools | `manage_predation` actions register/install/risk/hygiene/dispose/status; `predationRecoveryPath` (`src/farmbench/engine/predation.ts:548`) | source-verified |
| Night | `advancePredationNight` (`predation.ts:868`) in the shared Night pass | source-verified |
| Guardian dog | `guardianWalkReduction` (`species-husbandry.ts:602`) - installed ceiling 0.55, 30-day freshness, 40% health floor, fail-closed siting | source-verified |
| Rotation | `checkRotation` (`src/farmbench/engine/grazing.ts:512`), `grazePaddock` (`:256`), `PADDOCK_REST_DAYS_REQUIRED` 21 (`:68`), `RESIDUAL_MIN_CM` 8 (`:70`) | source-verified |
| Rest clock | `advancePaddocksNight` regrows and rests paddocks (per `lat.md/livestock-systems.md#Housing and grazing`) | source-verified (doc) |
| Stocking | `stockingDensityAuHa` (`housing-grazing.ts:138`), `overstockingMortalityUplift` (`:170`) applied by the livestock Night tick | source-verified |
| Housing | `checkHousingCapacity` (`housing.ts:668`) | source-verified |
| Dead stock | disposal deadlines/compounding (`livestock-husbandry.ts#disposalCompoundCharge`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`) | source-verified |
| Forage budget | `manage_forage` budget/status (forage tools) | source-verified |

## Gate results

- Exposed/reachable/executed: pass - predator controls are paid records with decay; grazing is refused until rest/residual gates pass.
- Effective: pass - stocking pressure drives condition and mortality; predation reduces herd state.
- Observable: pass - risk, rest days and alerts are published.
- Settled/durable: pass - paddock and control records persist.
- Repeatable: pass - rotation cycles.

No findings at this stage.
