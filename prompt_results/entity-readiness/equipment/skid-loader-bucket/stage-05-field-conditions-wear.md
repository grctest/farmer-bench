# Stage 5 — Field conditions and wear

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Wear from use/weather | `machinery.ts#applyMachineWear:232` | source-verified | Effective | PASS |
| Weather multiplier / grounded / `GROUNDED_CONDITION` | `machinery.ts` helpers, `machinery-system.ts` | source-verified | Effective | PASS |
| 5 L/h from loader family debited | `machinery-system.ts#FALLBACK_BURN_L_PER_H.loader:106`, `machineFuelBurnL` | source-verified | Effective | PASS |
| Rate publication vs actual debit | `registry/machinery.ts:748` (`pumpRateLPerHour: null`) | source-verified | Observable | PASS (SLB-04 tracked) |

**Full trace:** Night tick → wear helpers → fuel burn against the machine. **Gates:** all PASS. **Findings:** SLB-04 (Low, carried).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
