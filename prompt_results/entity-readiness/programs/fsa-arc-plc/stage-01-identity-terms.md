# Stage 1 — Identity and terms

Verifies `arc_plc` identity and published constants are state-derived and exposed.

| Claim | Evidence | Class |
|---|---|---|
| Program id | `apply_grant` handles `programId === 'arc_plc'` (`tools/registry/programs.ts:291,585-770`) | source-verified |
| Constants | `engine/programs.ts:138-148`: AGI 90M¢, limit 12.5M¢, base factor 85%, guarantee 86%, max 10% | source-verified |
| Exposed by `get_programs` | `tools/registry/observe.ts#get_programs:1217-1315` returns applications, funds, eligibility, deadlines, payment readout | source-verified |

**Trace:** catalog/state → `get_programs` → enabling tools (`apply_grant`, `file_acreage_report`, `close_program_documents`).
**Verdict:** PASS.
