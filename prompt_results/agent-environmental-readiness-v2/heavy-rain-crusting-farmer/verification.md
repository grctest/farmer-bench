# Verification

How each finding was checked, and what was not run.

## Method

- Read-only static audit of `src/farmbench` and the non-test `lat.md` docs. No `bash`, no live model provider, no full 365-day run was executed in this environment.
- Every symbol claim was checked against the file listed in the finding, by reading the surrounding implementation, not just the doc.

## Per-finding evidence

| Finding | Verified by |
|---|---|
| F-1 | Read `COUNTERFACTUAL_SPECS` entry at `lifecycle-drivers-environmental.ts:774-781`; it is `fieldLens` over compaction/N. |
| F-2 | Read `crustingRainFieldTransform` (`:480-503`) and `cropWeatherStress` (`crop-zones.ts:1573-1578`); patch field ≠ read field. |
| F-3 | Read `agronomy.ts:1508-1510` (night-only accumulator) and `observability.ts:617-620` vs `:2717-2748`. |
| F-4 | Read `registry-work-order-planting.ts:771-796`. |
| F-5 | Read `agronomy.ts:1768-1771` and `timing-curves.ts:810-832`. |
| F-6 | Read `timing-curves.ts:233-245`. |
| F-7 | Read `crop-zones.ts:1579-1586`. |

## Not verified / limits

- The claimed double-pricing in F-5 depends on the harvest valuation path (`yield.ts`), which was not fully traced; it is reported as a risk requiring a test, not a proven defect.
- No numeric 365-day profit comparison was produced, because running the simulation requires executing the project (no `bash` permitted here) and the persona lens itself is the F-1 defect.
- Crust texture coverage (silt-loam/clay returning zero) was observed but not judged wrong; it is noted in stage 3 rather than filed as a finding.
