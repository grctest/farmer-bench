# Findings and fixes — graze-rest parasite load (re-run)

Verdict **READY-WITH-GAPS**: the central dead-seam suspicion is resolved (the Night herd tick
reads the load and debits health/intake/loss/mortality, and health reaches NAV). The remaining
gaps are one observability dead seam, three calibration/loop closures, and missing paired
evidence. All findings below are **source-verified** in this checkout; no tests or runtime probe
were executed.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| High | 1 | F1 |
| Medium | 4 | F2–F5 |
| Low | 3 | F6–F8 |

---

## F1 [High] Paddock parasite readout is built but never exposed to the agent

- **Where:** `src/farmbench/engine/observe-views.ts#paddockCleanReadout` (866-943),
  `#projectEnvironmentalDerived` (1011, `graze` at 1060-1065), `#buildObservationTail` (2799);
  `src/farmbench/engine/observe.ts#buildObservation` (4013; `tail` destructure 4054-4106;
  `Observation` interface 2674; return 4331).
- **Why:** `PaddockCleanReadout` carries `parasiteLoad`, `daysToClean`, `restDays`,
  `parasiteBand` and the rotation gate, but `buildObservationTail`'s `derived` is never
  destructured into `Observation` and no read tool returns it (`get_field_status`'s
  `derivedForField` at `tools/registry/observability.ts#2341-2362` omits `graze`;
  `manage_pasture action=status` at `tools/registry/field-work.ts#1525-1537` returns only
  forage). `buildObservationTail` has one caller. So before allocation an agent cannot read the
  load/rest state of a paddock; it sees load only post-action (`graze_paddock`/`rotate_pasture`
  result data) or via the Night `PADDOCK_PARASITE_LOAD` notice (only at load ≥ 0.3).
  This is the same "built-but-dead" failure mode as the originally suspected seam, now on the
  observation side, and it blocks the Orientation stage of the lens.
- **Fix:**
  1. `observe.ts#Observation` — add `derived?: EnvironmentalDerivedReadout` and include
     `derived` from `buildObservationTail` in the `buildObservation` return.
  2. `tools/registry/observability.ts#derivedForField` — append `graze`/`stocking` rows, or add a
     `get_paddock_status` read to `tools/registry/housing.ts#housingToolEntries`.
  3. `observe-views.ts#paddockCleanReadout` — add `grazeDays`/`lastGrazeDay` and per-herd
     `intakeFactor`/`healthPenaltyPerDay`/`fecTargetEpg`; persist the graze stamps on
     `grazing.ts#PaddockState` and the graze tool state writes.

## F2 [Medium] Load gain uses planned days and ignores head / actual intake

- **Where:** `src/farmbench/engine/grazing.ts#grazePaddock` (256-321, increment 312-315),
  `#PARASITE_GAIN_PER_GRAZE_DAY` (99).
- **Why:** increment is `0.05 × demand.days`; `head`, `auPerHead`, `dailyForageKgPerAu` and
  `waterShare` affect `intakeKg` but not the load. One head and 500 head grazing the same days
  add the same load; residual-limited intake still adds the planned amount. A 7-day
  `graze_paddock` call adds 0.35 without advancing the day clock, while `rotate_pasture` adds
  0.05 per move — two different prices for one mechanism.
- **Fix:** `grazePaddock` accrue from consumed animal-days/forage (bounded by `PaddockState`
  cap 1) and publish the gain basis in `GrazeResult`; reconcile the `days` lever with the phase
  clock in `tools/registry/housing.ts#invokeGrazePaddock` (904-920).

## F3 [Medium] FEC draw ignores the paddock load

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`
  (`fec_test`, 35-104; draw 50-66) vs `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
  (`fecTargetEpg`, 1020) and the `PADDOCK_PARASITE_LOAD` notice (`livestock-tick.ts#975`).
- **Why:** the 2,500-cent FEC test draws `uniform(...) × 1500 × (1 − healthPct/200)`, independent
  of the paddock load and of the derived `fecTargetEpg` quoted in the notice. The agent cannot
  use the paid diagnostic to confirm which paddock is hot.
- **Fix:** key the draw on `parasiteLoadForHerd(state, herd).fecTargetEpg` with bounded noise
  (health as a secondary modifier) and publish the target beside the measured EPG.

## F4 [Medium] Drench never lowers the pasture load

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts#drench`
  (106-180, state write 156-168) and `src/farmbench/engine/herd-work.ts#runDrenchDecision`
  (476-590, state write 564-573); authority `livestock-husbandry.ts#drenchEfficacy` (938-979).
- **Why:** both handlers write animal-side state only (health, treatments, withdrawal,
  resistance, programme product). No `PaddockState.parasiteLoad` write exists in either path, so
  the pasture stays contaminated and the drenched herd re-ingests the burden on return; the
  "rest + drench" strategy under-delivers.
- **Fix:** after a successful drench, reduce the occupied paddock's load by
  `efficacy × (1 − refugiaShare)` with a `PARASITE_LOAD_FLOOR` floor, in both handlers' returned
  state.

## F5 [Medium] No paired grazing counterfactual

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES`
  (22-28), `#COUNTERFACTUAL_LENSES` (1613), V6 persona lens ids; committed artifact
  `docs/reference/scripted-year-baseline.json`.
- **Why:** no grazing/graze/parasite/drench lane compares continuous vs rotational grazing; the
  only rotation lane is the crop `v6-rotation-diversity-farmer` (1739). Profitability of rotation
  is therefore argued from the mechanic, not committed paired NAV evidence.
- **Fix:** add `graze_continuous`/`graze_rotational` paired specs (`metric: 'nav'`) and regenerate
  the reference artifact with the committed seed/checker.

## F6 [Low] Rest decay is weather-blind

- **Where:** `src/farmbench/engine/grazing.ts#decayParasiteLoad` (115-127),
  `#advancePaddocksNight` (388-455); call site `src/farmbench/engine/livestock.ts#450-460`.
- **Why:** fixed 0.95 per rest day regardless of temperature/moisture; the nightly call already
  has weather context but does not pass it. Winter and warm-wet rests decay identically.
- **Fix:** add an optional larval-mortality factor to `decayParasiteLoad`, threaded from the night
  weather, defaulting to the current byte-identical behaviour.

## F7 [Low] Per-paddock "days grazed" is not persisted

- **Where:** `src/farmbench/engine/grazing.ts#PaddockState` (26-46); graze stamps are written to
  the herd only (`tools/registry/housing.ts#763-766, 930-935`).
- **Why:** only `restDays` is on the paddock, so the agent cannot see how a load accumulated.
- **Fix:** add `grazeDays`/`lastGrazeDay`/`lastGrazeYearIndex` to `PaddockState`, write them in
  `grazePaddock`, and expose them in `paddockCleanReadout`.

## F8 [Low] `PADDOCK_PARASITE_LOAD` notice has no enabling tool

- **Where:** `src/farmbench/engine/livestock-tick.ts` notice at 965-977 (contrast `HERD_ATTRITION`
  at 950-963, which sets `enablingTool`).
- **Why:** a text-only agent is told to drench in prose but gets no structured next step to
  follow, weakening `lat.md/tools.md`'s "no phantom tool" contract.
- **Fix:** set `enablingTool: 'manage_livestock action=drench'` on that notice.

---

## Resolved since prior audit

Re-verified against the current source (the prior report in this folder was treated as a
historical lead only):

- **Nightly rest decay is live.** `src/farmbench/engine/livestock.ts#450-460` calls
  `advancePaddocksNight`; `grazing.ts#advancePaddocksNight` decays one rest day of load per night
  and preserves byte-identity when the paddock field is absent. (Prior lead: nightly decay dead.)
- **Herd-tick consequence is live.** `livestock-tick.ts#874-984` consumes
  `parasiteLoadForHerd` for intake (yield/gain), `healthPenaltyPerDay` in `dHealth`, a booked
  `parasiteLossCents` realized loss with `HERD_ATTRITION` notice, and a mortality share. This
  resolves prior **F5 "health penalty derived but not debited"**.
- **Health reaches value.** `scoring.ts#environmentalQualityBreakdown` (670-678) and
  `zone-observability.ts#livestockNavValueCents` (321-360) price the health/head delta into NAV.
- **Gain/decay constants and floor present.** `grazing.ts#99,101,107` (0.05, 0.95, 0.01) with
  bounded `decayParasiteLoad` and `Math.min(1, …)` cap.
- **Paddock validation and allocation live.** `rotationGate`/`checkRotation`, one-graze-per-day
  gate, mismatched-location refusal, and `establish_paddock` starting paddocks fully rested
  (`tools/registry/housing.ts#1252`). *(Caveat: the readout itself is still not exposed — F1.)*
- **FEC → drench → withdrawal programme live.** 2,500-cent FEC test, 1,500-cent drench with the
  three `drenchEfficacy` bands, 48/56-tick withdrawals via `recordTreatment`, and the
  `withdrawalTicksRemaining`/`checkLivestockSaleAllowed` sale gate. *(Caveat: the FEC draw and the
  drench's pasture effect are still disconnected — F3/F4.)*
- **Renamed/changed symbols confirmed present:** `livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (71,
  legacy/no live callers — the live cap is `livestock-movements.ts#HERD_MOVEMENT_CAP`),
  `livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` (1528),
  `livestock-constants.ts#WELFARE_MINIMUM_STANDARD` (8).

## Verified working (summary)

- **source-verified** graze days raise the bounded load; rest days decay it geometrically toward a
  visible floor; the nightly rest clock runs.
- **source-verified** the load reaches intake factor, health, realized loss and mortality on Night,
  and health reaches NAV.
- **source-verified** paddock allocation is validated and the rotation rest gate is enforced;
  drench is paid and withdrawal is respected at sale.

**Not re-probed:** no fixed-seed dispatcher run and no test command were executed for this audit;
runtime behaviour was not re-probed. All findings rest on current source/docs.
