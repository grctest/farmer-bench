# Stage 8 — Evidence and settlement

## Contract from the docs

- Soil tests are paid state-writing actions: the composite cost is debited,
  the record is persisted with conditions/warnings, and the delayed result
  settles through the night path once available.
- `lat.md/information-programs.md#Information dating` and
  `lat.md/precision-agronomy.md#Soil testing`: the delayed, noisy value must
  reach cash and state rather than instant ground truth.

## Code path verified (live-caller chain)

- Cash/ledger: `fieldWorkToolEntries`' `soil_test` handler
  (`src/farmbench/tools/registry/field-work.ts:1270-1295`) checks
  `state.finance.cashCents` and posts `postLedgerEntry(... 'Soil testing', [
  professional_fees debit, cash credit ])`.
- State: the same handler persists the `SoilTestRecord` on
  `field.soilTests` and, for precision grid, stores `managementZones` and
  `prescriptions`.
- Night settlement: `settleSoilTestNitrateCredits`
  (`src/farmbench/engine/soil-test.ts:533`) ← `settleStripTrialsNight`
  (`strip-trials.ts:329-334`) ← finance night system
  (`src/farmbench/engine/finance-system.ts:187`).
- Publication: `get_soil_report` (`observe.ts:976-1190`) exposes the record,
  status, age, credit, conditions and IDW raster only when available.

## What works (seed 1 runtime evidence)

`probes/probe-01-sampling-turnaround.seed1.out`,
`probes/probe-03-credit-decision.seed1.out`:

- **Cash/ledger**: day-1 `soil_test` moves cash by `-3000` and posts ledger
  `POST-000002`, memo `Soil testing`, `professional_fees` debit 3,000 /
  `cash` credit 3,000.
- **Record persistence**: the field holds one `SoilTestRecord` with
  `sampledAt {0,1}`, `availableAt {0,3}`, `turnaroundBusinessDays: 2`,
  conditions, warnings (none) and `uncertaintyMultiplier: 1`.
- **Delayed settlement**: no credit is applied at sampling; the record's
  `nitrateCreditSettlement` is absent until day 3, then contains
  `{ creditedKgHa: 47.5875, settledAt: { yearIndex: 0, day: 3 } }`.
- **Idempotence**: advancing another night leaves the settlement object and
  soil nitrate unchanged; the once-per-record stamp is respected.
- **No instant ground truth**: the pending report exposes no composites, no
  credit and no IDW raster; `get_field_status` / `get_zone_detail` withhold
  pending grid prescriptions; `get_observation` strips `soilTests`.
- **Decision settlement**: after availability the MRTN band drops from 167/200
  to 124.54/157.54 with `adjustmentsApplied: ['soil_test_nitrate',
  'organic_matter']`; the same call before availability does not.
- **Invalid-analyte settlement**: for invalidated conditions the engine probe
  returns `nitrateCredit: null`, so no fabricated credit is published or
  settled.

## What is broken or missing

### A. Settlement reports a credit even when zero kg/ha was applied (Low/Medium)

At seed 1 the soil nitrate pool is 55 kg/ha while the sampled measurement is
47.5875 kg/ha. `settleSoilTestNitrateCredits` computes
`nitrateGapKgHa = max(0, measured - pool) = 0` and applies nothing
(`soil.nitrateNitrogenKgHa` stays 55 on day 3 and day 4), but it still stamps
`nitrateCreditSettlement.creditedKgHa = 47.5875`. The readout does not expose
`appliedKgHa`, so an agent reviewing evidence cannot distinguish "credit
booked but no pool change" from "credit actually topped up the pool".

This is consistent with the unit test
(`tests/unit/engine/enh-nitrate-credit.test.ts`, "does not re-add the nitrate
stock it measured"), so the fix is reporting, not a digit change.

**Fix:** extend `nitrateCreditSettlement` with `appliedKgHa` (and optionally
`poolBeforeKgHa`/`poolAfterKgHa`), set from the existing local variables in
`settleSoilTestNitrateCredits`, and publish them in `get_soil_report`.

### B. The pending precision-grid leak bypasses the delay (see Stage 3)

`get_management_zones` publishes zone P/K rates at sampling time
(`probes/probe-04...out`), so the settlement contract of "nothing usable before
`availableAt`" does not hold for that read path. Fix belongs in Stage 3.

## Verdict for this stage

The settlement machinery is real and ordered correctly (cash → record →
night settlement → decision readout). The only gaps are reporting visibility
and the pending-zone leak covered in the stage 3 document.
