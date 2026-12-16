# Stage 5 — Fatigue, PPE, safety

**Verdict: fully functional.** Rest, PPE stock and safety inspection are real, and PPE changes injury odds on the same path as fatigue.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `rest_worker`, `buy_ppe`, `complete_safety_inspection`, `get_safety_status` | source-verified |
| Reachable | pass | worker/PPE cash/inspection prerequisites | source-verified |
| Executed | pass | `buyPPE` (`labour-compliance.ts:487`), `evaluateWorkSafety` (`safety.ts:72`), `safetyHazardRate` (21), `rollInjury` (`labor-system.ts:245`) | source-verified |
| Effective | pass | `ppeHazardFactor` (185) scales the injury/ergonomic rates; `flowerCutPPEStocked` is a hard gate on a flower cut (`crop-completion.ts:1494`, `labor.ts:280`); fatigue raises risk and availability | source-verified |
| Observable | pass | `ppeStatus` allocation/factor, safety status, injury notices | source-verified |
| Settled/durable | pass | PPE persists and merges; injury state persists; cash posted once | source-verified |

## Trace

- Engine: `buyPPE` (487), `ppeStatus` (232), `ppeHazardFactor` (185), `evaluateWorkSafety` (`safety.ts:72`), `safetyHazardRate` (21), `rollInjury` (`labor-system.ts:245`), `flowerCutPPEStocked` (`labour-compliance.ts:223`).
- Tools: `buy_ppe` (`compliance.ts:952`), `complete_safety_inspection`, `rest_worker`.
- Persisted state: PPE lines, worker injury/illness/fatigue, inspection record.
- Ledger/NAV: PPE cost, injury costs.

## Notes

PPE is not cosmetic: it gates the flower cut and lowers the injury roll, and stock past one unit per hand has no further effect (prompt 83 LC-2).
