# Findings and fixes - cold-start machinery farmer

Severity is judged for an AI agent playing a 365-day season through the public tools: can it detect the freeze, protect the fleet, and be rewarded for cold readiness?

Counts: Critical 0, High 1, Medium 5, Low 3.

| Id | Severity | Summary |
|---|---|---|
| CS-01 | High | Cold-start "365-day" evidence is a static fleet transform plus condition/repair projection; no day is simulated |
| CS-02 | Medium | Cold-start failure risk is a flat 25% at any freezing temperature |
| CS-03 | Medium | Applied cold wear is 4 vs 0.5 = 8x the non-winter baseline, not the named 4x |
| CS-04 | Medium | The capability gate uses field soil temperature while the Night pass uses air temperature |
| CS-05 | Medium | `appliedWearMultiplier`, cold exposure count and last exposure day are persisted but not published |
| CS-06 | Medium | Frozen-ground field work is paused before the cold-start/wear path, so cold field risk rarely fires |
| CS-07 | Low | `isFreezingSeason` mixes a temperature authority and a calendar prior with no hysteresis |
| CS-08 | Low | `COLD_START_UPSET_PCT` is reused for sprayer residual-water freeze risk |
| CS-09 | Low | No warming action exists; mitigation is only winter refuel and lay-up, and lay-up protectiveness is not reported |

## CS-01 - Static profit evidence

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1950-2012` (spec, arms, transform), `:2045-2100` (`coldStartDriverCounterfactual`), `:1027-1033` (persona lens), `:771-772` (`SOUND`/`WORN`).
- **Why it matters:** `COLD_START_DRIVER_HORIZON_DAYS = 365` is only a field on a row produced from one state transform; no season runs, so the claim that a fixed-seed year rewards readiness is unsupported.
- **Exact fix:** execute the two arms through `runLifecycleDriver` for 365 days on the same seed and assert `deltaNAVCents > 0`; publish the artifact. Replace the persona `machineLens` with the cold-start transform.

## CS-02 - Flat cold-start risk

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery.ts:1654-1662`; `src/farmbench/engine/machinery-system.ts:379-385`.
- **Why it matters:** -2 C and -25 C are identical (25%), while cold-soak loss scales with temperature (`machinery.ts:1678-1700`) - the two consequences disagree on severity.
- **Exact fix:** use a bounded temperature curve for the start risk (published table), or document the flat band as conservative; keep the water-freeze risk a separate constant.

## CS-03 - Cold wear ratio

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:454-456`; `src/farmbench/engine/machinery.ts:206`.
- **Why it matters:** `freezing ? 4 : 0.5` is an 8x ratio while the constant is named `COLD_WEAR_MULTIPLIER = 4`; docs and code disagree.
- **Exact fix:** either set the non-winter baseline to 1, rename the constant to `COLD_WEAR_MULTIPLIER_VS_BASELINE = 8`, or change the cold value to 2 and document the ratio.
- **Positive regression:** a cold hour wears exactly the published multiple of a warm hour. **Negative regression:** mud/frozen-ground multipliers compose unchanged.

## CS-04 - Two temperature authorities

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/scheduler/machine-capability.ts:262-291` (soil temperature or calendar); `src/farmbench/engine/machinery-system.ts:379-385` (air temperature via `workWeatherContext`); `machinery-system.ts:2606-2620` (mean of tMin/tMax).
- **Why it matters:** the same day can be refused at activation and non-freezing at Night (or the reverse), so cold risk is inconsistent between gates.
- **Exact fix:** choose one authority per use (field soil for field work, air for cold-soak), publish both with their basis, and document the choice.

## CS-05 - Invisible cold wear

- **Evidence class:** source-verified.
- **Location:** persisted at `src/farmbench/engine/machinery-system.ts:506,531` and `:2680-2687`; status tool at `src/farmbench/tools/registry/machinery.ts:655-848` does not publish them.
- **Why it matters:** the agent cannot verify the wear multiplier or the accumulated exposure that drive condition loss.
- **Exact fix:** add `appliedWearMultiplier`, `coldExposureCount` and `lastColdExposureDay` to the status row.

## CS-06 - Frozen-ground pause

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery-system.ts:283-310,331`.
- **Why it matters:** field orders on frozen ground are paused, so the 4x field wear and cold-start roll mostly require `trafficOverride`; the persona's edge is largely unreachable through ordinary winter work.
- **Exact fix:** document that cold field work is override-only, and make the override result state the cold wear and risk it accepted.

## CS-07 - Freezing predicate discontinuity

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery.ts:1589-1596`.
- **Why it matters:** the temperature authority and the calendar prior can disagree at the boundary with no hysteresis; callers pass different readings.
- **Exact fix:** add hysteresis (e.g. freeze below 0 C, thaw above 4 C) and a single documented reading per system.

## CS-08 - Shared 0.25 constant

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/machinery.ts:1654-1674`.
- **Why it matters:** diesel gelling and residual-water freezing are different mechanisms sharing one band and one message family.
- **Exact fix:** give water freeze its own constant and notice text.

## CS-09 - Mitigation gaps

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/machinery-logistics.ts:831-1030,1567`; no warming tool in the registry.
- **Why it matters:** the agent can refuel winter grade or lay up, but there is no warming action, no bulk winterisation, and the status does not say whether a lay-up is currently protective.
- **Exact fix:** add a warming/start-assist action and a bulk winterise action, and publish `layUpProtective` from `layUpCoverActive` (`src/farmbench/engine/machinery-system.ts:2442-2474`).
