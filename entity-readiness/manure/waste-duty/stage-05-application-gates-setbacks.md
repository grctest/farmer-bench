# Stage 05 — Application gates and setbacks — waste duty

Gate classification: **Partial (F-04)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 30/30/90 m and 200/50/800 ft | `manure-application.ts:527-546` |
| source-verified: winter windows for liquid CFO >500 AU | `manure-application.ts:142-248` |
| source-verified: `apply_manure` consumes gates | `tools/registry/manure.ts:397-540` |
| source-verified/absent: waste tools have no setback/winter gate | grep of `tools/registry/operations.ts` (collection/spill only) |
| source-verified: spill containment gate uses 24 h | `waste-system.ts#spillResponseMet:165-170`, `automation.ts:248-252` |

## Full implementation trace

Public tool/action: `apply_manure` (adjacent), `contain_spill` (waste).

Schema/registration: single entries.

Availability: application needs field/herd; containment needs an existing spill.

Handler → engine mutation: unsafe spreading reduces efficacy and records violations; late spill containment makes the spill "missed" in the Night inspection sample and triggers liability.

Scheduler/Night: inspection lottery and waste inspection post fines at Night.

Observation/alert: warnings in `apply_manure` data; spill status tool.

Ledger/NAV/settlement: no direct fine at tool time.

Invariants: waste/spill shape validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

The waste-domain equivalent of a setback gate is the 24-hour spill-response rule, which is live and consequential. Field-spreading setbacks/winter bans apply only through the adjacent `apply_manure` tool and are advisory and caller-overridable (F-04).
