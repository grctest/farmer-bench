# Stage 7 - Probe

Sell an in-spec and an out-of-spec lot under a fixed seed; compare the cash delta.

## Evidence matrix

| Case | Expected from source | Evidence | Class |
|---|---|---|---|
| In-spec | `quantity * (price + 150)` | `markets-specialty.ts:1524`, `specialty-contracts.ts:534-536` | source-verified |
| Out-of-spec | `quantity * max(0, price - 40 - discount)` | `markets-specialty.ts:1520-1523`, `specialty-contracts.ts:537-538` | source-verified |
| Delta | 190c/bu for the same `price` | arithmetic | source-verified |
| Missing spec | `MALTING_SPEC_REQUIRED`, no cash | `markets-specialty.ts:1425-1448` | source-verified |
| Caller prices | ignored | `markets-specialty.ts:1506-1519` | source-verified |
| Runtime comparison under `--seed 1` | not executed | - | not re-probed |

## Trace

Source-derived probe: take one barley lot with a persisted in-spec report and grade `malting`, settle quantity Q -> `Q * (price + 150)`. Take an otherwise identical out-of-spec lot -> `Q * (price - 40)`. The cash delta is `190 * Q` cents. If the agent passes `malting: true` without a contract, the in-spec branch is still taken (F40-01).

## Result

Not verifiable at runtime here. Arithmetic and branch logic are source-verified; the probe itself was **not run**.
