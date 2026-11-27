# Stage 08 — Failure modes and recovery — MMP

Gate classification: **Rejection codes Pass; Recovery Partial (F-09)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: below-threshold filing returns `PREREQUISITE` + `get_mmp_status` | `tools/registry/compliance.ts:73-83` |
| source-verified: annual update before initial returns `PREREQUISITE` | `compliance.ts:88-97` |
| source-verified: duplicate initial returns `ALREADY_FILED` | `compliance.ts:98-107` |
| source-verified: no due year returns `PREREQUISITE` | `compliance.ts:113-125` |
| source-verified: insufficient cash returns `INSUFFICIENT_FUNDS` with required/cash data | `compliance.ts:133-143` |
| source-verified: penalty markers prevent repeat fines | `compliance.ts:586-587,650-651` |

## Full implementation trace

Public tool/action: `file_report`, `get_mmp_status`.

Schema/registration: all codes registered in `tool-codes.ts`.

Availability: failure arms leave state unchanged.

Handler → engine mutation: success charges once and writes plan; failure returns unchanged state with `statusTool`.

Scheduler/Night: sweep charges late penalties once with dated notice; no cash mint on guard paths.

Observation/alert: rejection data specific; enabling tool via `statusTool` only on rejection.

Ledger/NAV/settlement: guard paths post nothing.

Invariants: plan shape and markers validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

Every enumerated MMP failure has a specific, non-destructive, registered rejection with an actionable status tool; penalty notices after a miss are dated and once-only but lack an observation-level enabling tool.
