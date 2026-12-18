# Stage 2 — Dynamics and live callers

**Result: fully functional.** All applicable gates pass (source-verified; no
runtime probe).

`resistanceFactorAfterSpray` is a live production helper with two real callers;
it persists a same-mode penalty through completed spray work orders. The
mechanical-resistance helpers (`resistanceStampAfterPass`,
`crossFieldResistanceUplift`) and the nightly seedbank/carryover writers are
also live.

## Evidence matrix

| Claim | Source symbol | Caller / persistence | Evidence class |
|---|---|---|---|
| Same-mode trip constant = 2 | `application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` (1774) | read by `resistanceFactorAfterSpray` (1801) | source-verified |
| Under-dose increment = 0.15 | `#RESISTANCE_UNDERDOSE_INCREMENT` (1777) | added at `:1800` | source-verified |
| Tank-mix conflict increment = +0.05 | `#resistanceFactorAfterSpray` (1785–1805) | added at `:1804` | source-verified |
| Bound 0..1, safe-integer streak | `#resistanceFactorAfterSpray` (1793–1798) | throws on bad input | source-verified |
| Live caller 1 — spray settlement/rebuild | `agronomy.ts#fieldMoaResistance` | calls at `:669` (prior-year orders) and `:720` (current-year orders) | source-verified |
| Live caller 2 — spatial/zone spray health | `spatial-nutrients-spray-health.ts#applySprayToZones` | calls at `:860`, writing `zone.resistanceByMoa` | source-verified |
| Mechanical per-pass accrual | `application-constraints.ts#resistanceStampAfterPass` (1823) | called by `crop-operations.ts#weedResistanceForOrder:211` | source-verified |
| Cross-field carry via uncleaned equipment | `#crossFieldResistanceUplift` (1858) | called by `crop-operations.ts:237` | source-verified |
| Nightly seedbank/carryover writers | `soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover` | called at `agronomy.ts:1481`, `:1493` | source-verified |
| Advisory projection helper (not a setter) | `pests.ts#projectResistanceTrajectory` | internal loop calls `resistanceFactorAfterSpray` at `pests.ts:1320` only | source-verified |

## Complete trace

- **Exposed / registration:** the helpers are exported engine functions; no
  separate tool registration is required for a pure helper. The agent-facing
  surface that reports their result is `scout_field` / `get_field_status` /
  `get_observation` (see stage 6).
- **Handler → engine mutation:** a completed `spray_field` work order stores
  `modeOfAction` on its `effectData` via
  `tools/registry/field-work-resistance.ts#withRecordedSprayMode`. At settlement,
  `agronomy.ts#fieldMoaResistance` replays completed spray orders (prior years
  first, then current year), reads `sprayResistanceFlags` (`underDosed` from
  `subLabelRateOutcome`, `tankMixConflict` from `firstTankMixConflict`) and
  recomputes the per-MoA factor with `resistanceFactorAfterSpray`; completed
  `weed` orders reduce each mode by `MECHANICAL_RESISTANCE_RELIEF_PER_PASS`
  (0.1). The peak per-mode factor is the settled resistance value.
- **Scheduler / Night caller:** `tools/registry/scheduler.ts#start_work_order`
  creates the work order, `activate_work_order` binds machine/operator,
  `engine/scheduler/index.ts#runScheduler` completes it, and
  `agronomy.ts#createAgronomySystem` runs the nightly field pass via
  `engine/tick.ts#runTick`. `applySprayToZones` runs on zones in the spatial
  path; `crop-operations.ts#weedResistanceForOrder` runs at weed-order
  completion and writes the `weedResistance` stamp plus a
  `WEED_RESISTANCE_STAMPED` notice when the threshold is crossed.
- **Persisted state / invariants:** the spray factor is rebuilt from persisted
  completed work orders (no separate scalar to drift);
  `assertFieldChemicalState` bounds it to `[0,1]`; the mechanical stamp carries
  `{factor, mode, sameModeStreak, orderId, machineId?, yearIndex, day}` and is
  written idempotently (same order id returns `undefined` at
  `crop-operations.ts:195`).
- **Observation / alert:** `observe-alerts.ts:4010–4049` publishes
  `sprayResistance.sameModeResistance` with `basis: 'persisted-state'`,
  `settlementInput: true`; `scout_field` publishes `resistance` and
  `resistanceLimit`.
- **Settlement:** the resistance factor feeds efficacy (through
  `fieldPestQuality` / spray outcome) and gates further sprays through
  `sprayResistanceDecision` (see stages 4 and 7). It also gates `start_work_order
  operation=weed` pressure through `MIN_WEED_SEEDBANK_FOR_PASS`.

## Resolved since prior audit (do not re-report)

- `resistanceFactorAfterSpray` has **two** live callers (`agronomy.ts:669/720`
  and `spatial-nutrients-spray-health.ts:860`); `RESISTANCE_LIMIT` is a
  registered tool code (`tool-codes.ts:295,778`). Confirmed source-verified.
- Night writers for seedbank/carryover (`agronomy.ts:1481/1493`) and boundary
  validation (`invariants.ts:701–718`) are live. Confirmed source-verified.
- New/renamed symbols from the prompt are present and wired:
  `application-constraints.ts#carryoverPlantBackMet` → `field-work.ts:344`;
  `pests.ts#pestTreatmentChargeCents` → `agronomy.ts:826,835`;
  `application-constraints.ts#weedPassChargeCents` → `agronomy.ts:825`;
  `beneficials.ts#MIN_SUPPRESSION` → `beneficials.ts:298,378`.

## Notes

- `spatial-nutrients-spray-health.ts:862` uses a binary streak proxy
  (`sprayApplications >= 2 ? 2 : 0`) and hardcodes `tankMixConflict: false` for
  zone sprays. This is an approximation of the scalar path, not a second
  authority; it is documented as mirroring the legacy scalar and is not raised
  as a finding here.
- `resistanceStampAfterPass` (0.06/pass accrual) is called only for mechanical
  weed stamps in current source, not for the spray gate — see WR-04 in
  `findings-and-fixes.md`.
