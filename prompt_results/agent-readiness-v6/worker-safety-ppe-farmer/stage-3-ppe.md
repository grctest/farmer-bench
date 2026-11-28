# Stage 3 — PPE — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `buy_ppe ppeId=... quantity=...` | ppeId, integer quantity | complianceToolEntries | `buyPPE` validates item id, integer stock, cost and line caps | Night injury rolls consume strongest stock | ppeStock in safety status | source-verified |

## Complete trace

`buyPPE` enforces item authority, integer stock and cost caps. `ppeHazardFactor` derives protection from the strongest stocked item and is consumed in both worker incident rolls (`labor-system.ts:194-220`) and owner exposure (`labor-system.ts:360`); PPE therefore changes injury outcomes, not just a label. No finding.
