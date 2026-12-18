# Stage 2 — Housing and siting: best and worst

Scenario reasoned about (not run): seed `beef-cow-calf-audit-7`, ruleset
`realism_v1`, canonical `standard` opening, 365-day horizon. Runtime not re-probed.

**Verdict: partially functional in source.** Pasture assignment, paddock rest
and rotation are real state; the housing cap reaches both the buy path and the
tick/welfare reads. The "check THI before committing stock" loop is only
indirect (no herd exists yet, so the heat readout appears after purchase).

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Housing cap 40 is the tick density denominator | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (densityRatio = headAfterFox / HERD_HOUSING_CAPS) | source-verified |
| Housing cap is the welfare space denominator | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (`density = head / HERD_HOUSING_CAPS`) | source-verified |
| Buy-side cap = 40 and structure headroom is checked | `buyLivestock` (`HERD_CAPACITY_CAPS`, `checkHousingCapacity` → `HOUSING_FULL`) | source-verified |
| Pasture acres are real state consumed by pasture intake | `src/farmbench/tools/registry/field-work.ts` entry `manage_pasture`; `src/farmbench/tools/livestock/livestock-tick-helpers.ts#pastureIntake` (debits `field.forageKgHa`) | source-verified |
| Rotation is state, not a notice | `src/farmbench/tools/registry/housing.ts` entries `move_herd`, `rotate_pasture`, `check_rotation`, `graze_paddock`; `src/farmbench/engine/grazing.ts#advancePaddocksNight` runs in `createLivestockSystem` Night pass | source-verified |
| 21-day rest and 8 cm residual gates | `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`, `checkRotation` | source-verified |
| Overgrazed pasture reduces available forage and therefore condition | `pastureIntake` (availableKg = forageKgHa × ha × 0.25) feeding `herdSufficiency` feedSufficiency → `conditionDrift`; overstocking via `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty` | source-verified |
| Winter hay barn: stored hay/silage need outside the growing season | `src/farmbench/engine/grazing.ts#winterRationForHousing` (beef 12 kg hay + 8 kg silage/head/day), consumed by `advanceHerdForTick` winter branch | source-verified |
| THI/heat danger is shown on a herd | `Observation.herds[].thi`, `heatDanger` (`src/farmbench/engine/observe.ts#HerdObservation`) | source-verified |
| Paddock-fence failure blocks moves | `fence_check`, `FENCE_DOWN` in `move_herd`/`rotate_pasture` descriptions | committed-artifact (tool docs) |

## Complete trace

- **Tools/schemas:** `manage_pasture` (field_work), `create_housing`,
  `move_herd`, `fence_check`, `rotate_pasture`, `check_rotation`,
  `establish_paddock`, `graze_paddock`, `heat_paddock_water`, `assign_pasture`
  (livestock, orders 81.3–82).
- **Registration/availability predicate:** all registered unconditionally in
  the housing group; none carries a herd prerequisite, so they are advertised
  before stock exists.
- **Handlers:** `invokeMoveHerd`, `invokeRotatePasture`, `invokeGrazePaddock`,
  `invokeAssignPasture`, `invokeCheckRotation`, `invokeHeatPaddockWater`
  (`src/farmbench/tools/registry/housing.ts`), `manage_pasture` handler in
  `src/farmbench/tools/registry/field-work.ts`.
- **Engine mutation:** `HerdState.paddockId`/`housingId`; `field.pastureAcres`
  and `field.forageKgHa`; `state.paddocks[].restDays/forageKgHa`; fence state.
- **Scheduler/Night caller:** `src/farmbench/engine/livestock.ts#createLivestockSystem`
  runs `advancePaddocksNight` and pasture regrowth on Night; grazing debits run
  in `advanceHerdForTick` every phase through `pastureIntake`.
- **Persisted state/invariants:** pastures on fields, paddocks in
  `FarmState.paddocks`, herd `paddockId`/`housingId`; `assertHousingInvariants`
  called from `assertLivestock`.
- **Observation:** herd `thi`, `heatDanger`, `coldDanger`, `frozenFraction`,
  `drinkableWaterL`, `capacityHead`, `predationRiskBand`, `coverDaysRemaining`;
  field/pasture reads through `get_fields` and `get_herd_status`.
- **Ledger/NAV settlement:** bedding draw posts `postBedding`; winter hay/silage
  top-up posts feed expense from inventory; pasture land is a NAV land asset.

## Findings

- **BF-11 (Low)** — A purchased beef herd has no recorded age or weight, so the
  first tick values it from `CALIBRATED_START_WEIGHT_KG` = species wean weight
  (250 kg), which `bodyConditionScore(250, 550)` maps to BCS 1. A breeding
  cow-calf herd is thus modelled as a thin weaner until it gains weight, which
  skews dystocia (dam 550 kg default only while unweighed), cull value and the
  breeding condition gate. See `findings-and-fixes.md`.
