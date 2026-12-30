# Orientation — the flock readout before production is counted

## Scope

Does the flock readout expose light hours, lay multiplier and molt state before
any production is counted?

Source: `src/farmbench/engine/observe-alerts.ts` (eggLay/flock block),
`src/farmbench/engine/poultry.ts#poultryFlockObservation` (line 1044),
`src/farmbench/engine/poultry.ts#poultryNextActions` (line 1103),
`src/farmbench/tools/registry/poultry.ts` (`manage_poultry action=status`).
Docs: `lat.md/livestock.md#Poultry lifecycle and hatchery`,
`lat.md/livestock-systems.md#Nutrition and growth`.

## What works (`runtime-probed`)

Probe `probes/probe-orientation.seed1.ts` (seed 1, day 1, fresh run):

- After `manage_poultry action=register herdId=H-001`, `buildObservation(state)`
  publishes, with zero `productUnits` recorded:
  - `eggLay`: `{ layingHead: 60, layMultiplier: 0.85, uncollectedEggs: 0,
    eggsPerHenPerDay: 0.722, enablingTool: "perform_species_chore action=collect_eggs" }`
  - `flock`: `{ registered: true, photoperiodHours: 14, stimulatoryHours: 14,
    daysToMolt: 0, moltRecoveryRemaining: 0, enablingTool: "manage_poultry action=molt" }`
- `eggLay.layMultiplier` agrees with the engine's live
  `layerProductionFactor(herd, clock).multiplier` (0.85 at the seeded onset of
  lay; the age factor is 0.85 because the batch is at day 0 of the mature ramp).
- The readout is agent-facing and pre-production: it exists before any tick
  accrues units, so the agent can see the light programme and expected lay
  factor before deciding.

## What is broken or missing

1. **`manage_poultry action=status` reports a different multiplier than the
   live engine (`Medium`, finding 2).**
   `src/farmbench/tools/registry/poultry.ts` line 298 calls
   `layerLayMultiplier(batch)` with no clock and does not apply the molt cap.
   Probe: before any molt, status says `layMultiplier: 1` while the observation
   and the live tick use `0.85` (age curve). After `manage_poultry action=molt`,
   status says `0.94` (shell quality 94) while the observation says `0.15`
   (molt suppression) and `moltRecoveryRemaining: 45`.
   The status payload also has no `moltDay` / `moltRecoveryRemaining` /
   `daysToMolt` fields at all, so an agent cannot tell a molting flock from a
   laying one through the tool readout.
2. **`flock.enablingTool` always points at `molt` on a healthy laying flock
   (`Low`, finding 5).** `poultryFlockObservation` returns
   `manage_poultry action=molt` whenever `daysToMolt === 0 &&
   moltRecoveryRemaining === 0 && active?.kind === 'layers'`; a freshly
   registered laying flock is never a good moment to force a molt.
3. **`daysToMolt` is always `0` for every laying batch** (it is computed as
   `laying !== undefined ? 0 : ...`), so it reads as "molt due now" rather than
   "eligible to molt". Minor, readout-only.

## Verdict

**Exposed and observable, with one misleading duplicate readout.** The
observation surface satisfies stage 1; the `manage_poultry status` readout
should be aligned with `layerProductionFactor` and publish the molt fields.
