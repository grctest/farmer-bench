# Stage 2: Preapproval

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `apply_eqip_preapproval` (programs domain, `M/A/E`) | `programs.ts:1406` |
| Reachable | Known field, non-empty practice; no conservation or stacking violation | `programs.ts:1417-1486` |
| Executed | Appends `eqip_preapproval:<year>:<field>:<practice>` | `programs.ts:1444-1493` |
| Effective | Claim requires the exact preapproval key for field and practice | `programs.ts:840-847`, `:911-923` |
| Observable | Claim returns `preapproved: true`; `ALREADY_PREAPPROVED` on repeat | `programs.ts:1140-1147`, `:1458-1467` |
| Settled | No cash | same |
| Repeatable | Once per year/field/practice | `programs.ts:1450-1468` |

## Trace and notes

- **F-01 (High):** preapproval has no chronology guard. It can be requested after completed practice work; the claim only asks whether the key exists (`programs.ts:898-910`, `:911-923`). The prompt's EQ-03.
- **F-02 (Medium):** the practice is any non-empty string (`programs.ts:1433-1443`); it is not checked against a conservation-practice list, and no acreage or expected cost is bound to the preapproval. A caller can preapprove an arbitrary label and later spend field work under it.
- Conservation check here is only `crp_planting` (stage 3).
- Caller cost/acres/approved are echoed as ignored (`programs.ts:1414-1416`).

Findings: F-01, F-02.
