# Stage 7: Observation and alerts

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_programs` in observe domain, phase `*` | `observe.ts:1304` |
| Reachable | Read-only | `observe.ts:1307` |
| Executed | Derives enrolled parcels and CRP terms from persisted applications | `observe.ts:1369-1400` |
| Effective | Reads `CALIBRATED_PROGRAMS.crp` and `crpPaymentDay`, the same authority as Night | `observe.ts:1373-1385` |
| Observable | `paymentMonth`, `paymentDay`, `annualCapCents`, `contractLengthYears`, `deadlines`, `enablingTool` | same |
| Settled | Read-only | same |
| Repeatable | Pure projection | same |

## Trace and notes

- The CRP block appears only after enrollment (`crpParcels.length > 0`), so an agent that has not enrolled sees no CRP terms.
- `get_programs` does not publish the enrolled parcel's rental quote or remaining cap; the agent must infer both from the constants. Low observability gap.
- The rental deadline names `get_programs` as its enabling tool, which is a read, not an action; there is no CRP action to take at the deadline.

Findings: F-04 (Low).
