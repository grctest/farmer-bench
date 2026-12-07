# Verification

## Method

Read-only static audit of `src/farmbench` and the non-test `lat.md` docs. No `bash`, no live model provider, no 365-day run was executed here.

## Per-finding evidence

| Finding | Verified by |
|---|---|
| F-1 | Read `COUNTERFACTUAL_SPECS` at `lifecycle-drivers-environmental.ts:789-795`; entry is `soilLens`. |
| F-2 | Read `causalComplaintSignals` (`community.ts:1010-1065`) and its nightly application (`:1428-1463`). |
| F-3 | Read `agronomy.ts:1460-1467` vs `observability.ts:2434-2441`. |
| F-4 | Read `observability.ts:2496-2499` vs `agronomy-field-weather.ts:352-360` and the fallback in `soil.ts:1434-1441`. |
| F-5 | Read `coverFractionForField` (`soil.ts:1369-1377`). |
| F-6 | Read the tool description and payload at `observability.ts:2479-2521`. |

## Not verified / limits

- The complaint-frequency claim in F-2 (nearly every field every week) follows from the annual-rate units and the 25 kg/ha threshold; it was not simulated.
- The magnitude of the read-vs-settle runoff difference in F-4 depends on infiltration on the day; the direction (read ≥ settle) follows from precip ≥ runoff.
- No numeric profit comparison was produced (no execution permitted; F-1 blocks attribution).
