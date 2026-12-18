# Stage 11 — Profit, invariants and repeatability

**Verdict: not verifiable.** Evidence: **source-verified** for structure;
**not runtime-probed** for economics. Finding: FH-07 (Medium, horizon caveat).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E | Tools available (stages 1-10) | source-verified |
| R | No hidden prerequisite blocks scout/spray/harvest | source-verified |
| X | `runTick` runs 16 systems in canonical order each phase | source-verified |
| F | Pressure → quality → lot → cash/NAV chain has live callers | source-verified |
| O | Observations/alerts disclose state | source-verified |
| S | `assertSummaryInvariants` each tick, `assertStateInvariants` on validate cadence, `scoreFarmRun` dual-basis | source-verified |
| P | **Not verified** — no fixed-seed 365-day run executed; winter-wheat maturity on seed 1 is source-documented unreachable in-year | source-verified (structural) / not runtime-probed |

## Complete trace

- **Public tools/actions:** `scout_field` → `spray_field` → `activate_work_order`
  → `harvest_field` → `settle_elevator`/`sell_spot` → `get_nav_breakdown`; all
  registered once and provider-visible.
- **Dispatcher/scheduler:** `createSession`/`invokeTool` enforce budgets and
  idempotency (`runner/dispatcher.ts`); `runScheduler` binds resources; clock
  tools `end_phase`/`end_day`/`reflect` advance time through the dispatcher.
- **Tick/Night:** `runTick` (`engine/tick.ts:83-120`) runs `clock → climate →
  events → scheduler → agronomy → … → finance → scoring → observation`; the
  agronomy slot advances FHB pressure and quality, finance posts charges and
  ledger, scoring reads NAV, observation publishes alerts. `assertSummaryInvariants`
  always runs; full `assertStateInvariants` runs under `options.validate ?? true`.
- **Persisted state/invariants:** field quality/pressure on `field.cropStand`;
  work orders and ledger in `state`; lot in `inventory`;
  `assertFieldChemicalState` checks resistance bounds; harvest summaries
  reconciled; `scoreFarmRun` (`engine/scoring.ts`) produces holding and forced
  liquidation bases; `terminalSettlementPosting` posts forced-basis payout only.
- **Observation/alert:** as stages 6 and 9; alerts are derived from persisted
  state each round.
- **Ledger/NAV settlement:** spray charge `round(2400 × acres)` at completion;
  harvested lot value `base_price × settledValueFactor`; sale payable via
  `settledLotPriceCents`; NAV includes lot value and `pestEconomics` has no
  independent NAV bucket (correctly advisory).

## Profit reconciliation (source-derived, **not** runtime-probed)

The intended chain is: a wet flowering window raises `infectionPressure`;
threshold scouting (`pestTreatmentDecision` with crop value from
`pestCropValueCentsPerAcre`) triggers a head-timed fungicide; a completed
fungicide costs `2,400 × acres` cents and earns `sprayedAtHead`; harvest then
applies `fusariumTimingAdjustment` (sprayed: 1.0-1.05 / US No. 1-2; unsprayed
at ≥0.5: 0.55-0.7 / sample). Resistant repeat passes reduce reset efficacy
through `fieldMoaResistance`. All links are present in source, but whether a
fixed-seed season is *profitable* with FHB, and whether the treatment saves more
than 2,400¢/acre on seed 1, is not measured here. Per the prompt, generic
reference profitability and one seed cannot establish entity profitability.

## Repeatability and horizon caveat (FH-07)

- Work-order history and `assertFieldChemicalState` make resistance
  structurally persist across ticks and year boundaries; `isActiveBeneficialRelease`
  expires records at year boundaries so a second season is not locked.
- `lat.md/crops.md` states (and `tests/unit/engine/enh-weather-calibration.test.ts:631-664`
  pins) that **in-year maturity on seed 1 is unreachable** for winter wheat,
  with or without the photoperiod gate. Flowering is at
  `STAGE_GDD_FRACTIONS.flowering = 0.5` of maturity thermal time
  (`phenology.ts:186`), so flowering *may* be reachable even when maturity is
  not, but no dispatcher run was performed to confirm a winter-wheat FHB
  flowering/harvest loop on the declared seed. Barley is the in-horizon host
  for any future runtime probe.
- A second-season run on either host, and `assertStateInvariants` across the
  year boundary, remain **not verified** by this source-only audit.
