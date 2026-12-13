# Stages 6-7 — Dating and decision

## Stage 6: does information-date arithmetic make staleness explicit?

**Partially.** Soil-test records carry their own `SoilTestDate` (`yearIndex`, `day`) and the
tools report `sampledAt`, `availableAt`, `ageDays` and per-test `validityWindowDays`
(`tools/registry/observe.ts:1010-1044`). `soilTestAgeDays` uses the same 365-day absolute
arithmetic as `info-state.ts` (`engine/info-state.ts#infoDate`, `#addInfoDays`), and the
docs say explicitly that soil tests are a separate timing seam outside `infoNotExpired`
(`lat.md/information-programs.md#Information dating`).

Gaps:

- `validityWindowDays` is guidance only: "age is reported without expiry enforcement"
  (`observe.ts:1029-1037`). No read or decision rejects a stale test.
- The nitrate credit's freshness decays only under active crop growth
  (`soilTestNitrateCredit`, half-life 30 days); on fallow ground `freshnessFactor` stays 1
  for an unbounded age. That is a modelling choice, but it means a year-old fallow test is
  credited at full value with no staleness marker in the credit object besides `ageDays`.
- `get_soil_report` publishes the *potential* credit, not the settled/applied amount
  (L3).

## Stage 7: does the credit change a real `fertilise_field` nitrogen rate?

**No.** Callers use the credit to *inform*:

- `get_corn_mrtn_n_rate_band` subtracts the credit from the MRTN min/max band with
  `adjustmentsApplied: ['soil_test_nitrate']` - a read-only recommendation
  (`tools/registry/observe.ts:756-800`; `lat.md/precision-agronomy.md#Soil testing`).
- `createFertilizerWorkOrder` computes a corn-on-corn N recommendation and **warns** when a
  requested rate is below it, but does not override the rate
  (`registry-work-orders.ts:1440-1480`).
- `fertilise_field` reports `appliedNitrateCreditKgHa` on the test result but the applied
  `rate_lb_ac` is caller-chosen (`field-work.ts` handler; docs line).

No tool derives the fertilizer rate it applies from the soil nitrate credit. The agent
remains responsible, which the docs state, but the lens's "delayed value changes a
decision" is satisfied only at the advisory/warning level. Evidence that an agent *uses*
the warning (or a test that a rate changes) does not exist.

**Fix direction:** either let `createFertilizerWorkOrder` default its rate to the credited
recommendation with an explicit override flag (and test the resulting work order), or add a
decision-support field to `get_soil_report` that states the exact rate delta the credit
would justify.

**Runtime not re-probed.**
