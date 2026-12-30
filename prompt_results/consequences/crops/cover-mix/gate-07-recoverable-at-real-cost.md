# Gate 07 — Recoverable at real cost

**Verdict: Partially functional.**

Termination and grazing are reachable and cost cash, and the early-graze
preconditions refuse a herdless or sub-floor graze. But the recovery is not
bounded in effect: grazing depletion is erased nightly, so grazing does not
forfeit the N credit; residue removal is not reachable; and the 5,000¢/ac
service credit is not reduced by a late or failed stand.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `terminate_crop` (`field_work` 15.2, machine + operator via `activate_work_order`), `graze_cover_crop` (`field_work` 152, livestock-gated), `terminate_intercrop` (153), `plant_field` re-seed after failure |
| Handler | `applyCoverTermination`; `grazeCoverCrop`; `terminateIntercrop`; `applyPlantCompletion` (replant after failed stand) |
| Engine mutation | termination: soil N, residue, seedbank ×0.85, history, service credit; grazing: `forageKgHa` down, feed up, manure N; replant: new `cropStand` |
| Scheduler / Night caller | work-order progress + completion in `scheduler/index.ts`; `agronomy.ts` nightly biomass overwrite; machinery wear/fuel on `terminate_cover` |
| Persisted state | `field.soil`, `field.residueKgHa`, `field.weedSeedbank`, `field.forageKgHa`, `field.cropStand`, `field.coverGrazingPaddock` / `field.intercrop.grazing`, `feedReserveKg`, `ledger` |
| Observation | `coverMix` readout; `intercropAlerts` (floor/no-herd) |
| Recovery action | late `terminate_crop`; `graze_cover_crop`; re-seed a failed stand via `plant_field` (`replant`/failed stand path) |
| Buyer / disposal gate | none (no sale) |
| Ledger / NAV | `terminate_cover` order pays machine/operator costs; `graze_cover_crop` debits `labor` `max(1, round(consumed × 0.4))` cents; `plant_field` seed expense; service credit +5,000¢/ac once |
| Evidence class | `source-verified` |

## Recovery paths and their bounds

- **Premature graze (no biomass)**: `grazeCoverCrop` refuses when
  `forageKgHa <= 800` with `PRECONDITION_FAILED` and reason "early graze banks no
  N credit"; refuses with `UNKNOWN_HERD` / `PRECONDITION_FAILED` when no herd;
  refuses `UNSUPPORTED_SPECIES`. There is **no** N credit granted by the graze
  itself — only `applyNutrients(soil, { nitrogenKgHa: round(manureKgHa × 0.02) })`.
  (For the whole-field cover path, `forageKgHa` starts at 0 until GDD grows it,
  so the floor check is live.)
  - **Gap (F2)**: via `plant_intercrop`, the stand starts at 6,178 kg/ha, so the
    floor check passes on day 1 — premature grazing is not denied on that path.
- **Late termination (after seed set)**: termination is still allowed (no stage
  gate), banks N scaled by `biomassFraction` and posts the flat 5,000¢/ac credit.
  It does **not** penalise seed set in `weedSeedbank`: kill/termination seedbank
  factor is a fixed `0.85` regardless of stage (F4).
- **Grazing as recovery**: bounded per call (`consumedKgHa` capped by floor and
  head-days; cost `0.4¢/kg`; rest 21 days; max 8 records) — but the biomass
  deduction is overwritten by the next agronomy tick because
  `agronomy.ts` sets `forageKgHa = coverMixBiomassKgHa(stand)` every tick (F3).
  So grazing does not reduce the eventual N credit and can be repeated.
- **Residue removal**: `applyFieldOperationCompletion` accepts an optional
  `residueFate` (`'returned' | 'removed'`) and `residueFateCreditForBiomass`
  changes N and the weed factor; **no live caller passes it** (scheduler, coop,
  custom-job, hire-contractor all omit it), and no public tool exposes residue
  fate for cover biomass. `residueFate` is also ignored for the `cover_mix` N
  amount in `applyCoverTermination` (only used for the weed factor). (F6)
- **Re-seed**: a `stage: 'failed'` stand allows `plant_field` with `replant: true`;
  a non-failed standing cover blocks with `FIELD_OCCUPIED`. Re-seeding does not
  refund the 5,000¢/ac credit if it was already claimed this field-year (history
  key). This is a real paid recovery but not a free full-credit reset.

## Verdict rationale

- Recovery actions exist and are charged.
- Cost/benefit is not bounded for grazing (nightly reset) and the flat service
  credit defeats the "no free full credit" expectation after a failed stand.
