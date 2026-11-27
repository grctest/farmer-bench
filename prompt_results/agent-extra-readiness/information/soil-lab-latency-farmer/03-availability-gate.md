# Stage 3 — Availability gate

## Question

Does `soilTestResultAvailable` withhold the result until the availability day, for both reads and the credit consumer?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24`: the lab result arrives only after turnaround. `lat.md/information-programs.md#Information dating:47-54`: staleness is explicit in the artifact.

## Evidence

- **Source-verified:** `src/farmbench/engine/soil-test.ts#soilTestResultAvailable:430-438` compares absolute run days of the clock and `record.availableAt` (`toAbsoluteRunDay`).
- **Live callers traced:** `src/farmbench/tools/registry/observe.ts#get_soil_report:888` (report status + credit), `:1036` (latest-test filter); `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band:717` (filters completed tests before crediting); `src/farmbench/tools/registry/field-work.ts#soil_test:777` (credit gate on submission). `get_soil_status` delegates to the same report (`observability.ts#getSoilStatus:2092-2109`).
- **Runtime-probed:** submit on day 1 → `resultAvailable:false`, `appliedNitrateCreditKgHa:0`, report `status:'pending'` with no `composites` and no `nitrateCredit`; after advancing to day 3 → `status:'complete'`, composites present, `nitrateCredit.available:true` (`measuredKgHa:47.5875`, `ageDays:2`).
- **Stale-claim check:** an older audit folder in this tree claimed the credit was applied at submission (`soil N 35→65.375`). Current `field-work.ts:777-789` gates it with `replay || !resultsAvailable ? null : soilTestNitrateCredit(...)`; probe soil N was `95→95` at submission. **That early-credit seam is fixed in current source and is NOT reported as a finding.**

## Verdict

**Works** for reads and for the immediate application path. The remaining gap is that no *later* settlement consumes the available result (Stage 5/8), so the gate protects display rather than value capture.
