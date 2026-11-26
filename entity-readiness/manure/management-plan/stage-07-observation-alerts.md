# Stage 07 — Observation and alerts — MMP

Gate classification: **Partial (F-09)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: status carries dues, quotes, filing status | `manure-management.ts#manureManagementStatus:133-178` |
| source-verified: notices dated and non-destructive | `compliance.ts:631-641`, `:690-699` |
| source-verified/absent: no MMP fields in `buildObservation` | grep of `observe.ts`/`observe-views.ts` for `mmp` returns none |
| source-verified/absent: no enabling tool for MMP notice codes | `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` |
| source-verified: rejection data carries `statusTool:'get_mmp_status'` | `tools/registry/compliance.ts:80,94,104,122,242` |

## Full implementation trace

Public tool/action: `get_mmp_status`, `get_manure_applications`, `get_waste_status`.

Schema/registration: read-only tools single, phase `*`.

Availability: status needs animal catalog, else `VALIDATION_ERROR`.

Handler → engine mutation: none.

Scheduler/Night: sweep posts notices after filing anniversary.

Observation/alert: `buildObservation` has no MMP section; notice enabling tool only through rejection payloads, not through the notice map.

Ledger/NAV/settlement: none.

Invariants: notice ids unique.

Evidence class: source-verified; no runtime probe.

## Conclusion

A deliberate status tool exposes MMP data on demand, but the proactive observation surface omits due dates and fines, and MMP penalty notices carry no enabling tool.
