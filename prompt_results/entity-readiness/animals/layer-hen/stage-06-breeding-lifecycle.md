# Stage 6 - Breeding and lifecycle timing, including too early and too late

Verdict: **Partially functional.** The hatchery-to-lay chain is real and enforced (21-day
incubation, placement, 126-day rearing, photoperiod/molt production factor, 45-day molt
recovery), and the 126-day growth curve is separate from the 540-day calibrated baseline.
The herd-level age clock is not advanced by hatchery placement for layers, and several
advertised timing penalties are implicit rather than priced.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 6.1 | The layer lifecycle path exists: incubator egg -> hatch -> pullet -> laying hen -> spent hen | source-verified | `engine/poultry.ts:293-639,818-902`; tools `manage_poultry` (`tools/registry/poultry.ts`) | Confirmed |
| 6.2 | 21-day incubation is enforced | source-verified | `poultry.ts:30,404-406` (`INCUBATION_DAYS`) | Confirmed |
| 6.3 | `setIncubatorEggs` charges 120 cents/egg and caps batches | source-verified | `poultry.ts:36-39,312-389` | Confirmed |
| 6.4 | Hatch is seeded fertility x contamination | source-verified | `poultry.ts:391-459`; RNG stream `hatchery` | Confirmed |
| 6.5 | `placeChicks` raises herd head and respects housing | source-verified | `poultry.ts:462-524` | Confirmed |
| 6.6 | Species cap can be exceeded at placement when a facility is bound | source-verified | `poultry.ts:481-495`; no invariant checks head <= `HERD_HOUSING_CAPS` | **Medium finding LH-F6**, **Low LH-F18** |
| 6.7 | Layer placement advances the herd age clock like the broiler branch | source-verified | `poultry.ts:507-517`: `daysSinceBirth`/`avgWeightKg` are stamped only for broilers; `cullClassForHerd` reads `herd.daysSinceBirth` (`livestock-cohorts.ts:1537-1548`) | **Medium finding LH-F5** |
| 6.8 | Rearing is 126 days before laying | source-verified | `poultry.ts:31,834-845` (`PULLET_REARING_DAYS`) | Confirmed |
| 6.9 | Photoperiod and molt multiply egg output | source-verified | `poultry.ts:641-720`; consumed `livestock-tick-helpers.ts:369-372,566-575` | Confirmed |
| 6.10 | A forced molt is a priced intervention with a recoverable dip | source-verified | `poultry.ts:43,587-639` (2,500 cents, 0.15 multiplier while molting at `710-719`, 45-day recovery at `849-865`), tool path `manage_poultry action=molt` | Confirmed |
| 6.11 | A molt before maturity is refused | source-verified | `poultry.ts:598-616` requires a `laying` batch; only rearing batches are immature | Confirmed |
| 6.12 | Growth is 0.04 kg -> 2.0 kg in 126 days, FCR 2.2 | source-verified | `livestock-growth.ts:149-160` (`SPECIES_GROWTH_CURVES.layer`); FCR consumed `calibratedFeedConversionRatio` | Confirmed |
| 6.13 | The calibrated layer baseline is a separate 540-day horizon | source-verified | `calibrated-livestock.ts:103-108` (`daysToMarket: 540`); distinct from the 126-day curve | Confirmed |
| 6.14 | `survivorsAfterDays` is a re-export with no live caller and advisory arithmetic | source-verified | `calibrated-livestock.ts:292-320`; only caller is `cohortSurvivorProjection` (`313`), itself with no engine caller | Confirmed as documented |
| 6.15 | The full incubator-to-spent-hen chain is reachable inside the 365-day horizon | source-derived | Chick placed day X is laying at X+21+126 = X+147; spent at age 400 -> X+526, which is beyond a 365-day run. A bought point-of-lay flock (age 126) reaches age 400 on run day 274. The 540-day productive horizon (age 666) is never reachable in one 365-day season | **Reachability gap** (no finding against code; horizon limitation, see verification.md) |
| 6.16 | Too-late culling wastes feed | source-verified (implicit) | The flock keeps consuming feed every tick; the only explicit late price is the cull curve months-late discount (`livestock-ration.ts:1477-1488`, capped at 12 months by `livestock-cohorts.ts:1542-1544`) | Partial |
| 6.17 | `expectedPlacementDays` reports the placement day | source-verified | `poultry.ts:386` returns `clock.day + INCUBATION_DAYS` (the hatch day) | **Low finding LH-F10** |
| 6.18 | Re-registering the poultry cycle is rejected with a clear code | source-verified | `poultry.ts:164-166` returns `ALREADY_CONTAINED` for an already-registered herd | **Low finding LH-F15** |

## Trace

- **Public tool/action and schema** - `manage_poultry` actions `register`, `set_eggs`,
  `place`, `light`, `molt`, `status` (`tools/registry/poultry.ts:33-156`), with `herdId`/
  `herd_id`, `batchId`/`batch_id`, `eggs`, `hours`.
- **Registration/availability predicate** - single entry order 94.93, domain `livestock`,
  phase `M/A/E`; no `available` predicate and no `prerequisite`.
- **Handler** - the `invoke` switch at `tools/registry/poultry.ts:157-276`.
- **Engine mutation** - `registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`,
  `placeChicks`, `setLayerLightProgram`, `startForcedMolt`, `advanceLayerProgramNight`.
- **Scheduler/Night caller** - `advanceHatcheryNight` and `advanceLayerProgramNight` run in
  `runNightDomainPasses` (`labor-system.ts:537-538`), every Night.
- **Persisted state and invariants** - `HerdState.poultryCycle` (batches, incubator capacity,
  molt count), `daysSinceBirth`; `assertPoultryState` (`invariants-livestock.ts:467-514`)
  caps batches at 12, requires unique ids, valid phases/kinds, `hatched <= eggsSet`, a
  photoperiod in 8..18, and a herd age stamp for placed broiler cohorts (layers are not
  checked).
- **Observation/alert** - `poultryAlerts` (`poultry.ts:905-1001`), `poultryNextActions`
  (`1060-1136`), `poultryFlockObservation` (`1003-1057`) through
  `observe-alerts.ts:4240-4261`; `poultryNextActions` is published by `buildObservation`
  (`observe.ts:4481`).
- **Ledger/NAV settlement** - hatching eggs and molt fees debit `livestock` / credit `cash`
  (`poultry.ts:91-110`).
- **Exact source symbols** - `INCUBATION_DAYS`, `PULLET_REARING_DAYS`, `MOLT_RECOVERY_DAYS`,
  `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `advanceLayerProgramNight`,
  `layerProductionFactor`, `startForcedMolt`, `SPECIES_GROWTH_CURVES`,
  `SPECIES_LIFECYCLE_BASELINES`, `survivorsAfterDays`.
- **Evidence class** - source-verified and source-derived arithmetic. No runtime probe.
