# Stage 1 — Identity and catalog

**Entity:** `skid_loader_forks` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Distinct T1 `construct` catalog entry | `equipment.json:493-518` | source-verified | Exposed | PASS |
| 1.2 m width, 165000/82500/4400¢, 0-day lead | `equipment.json:500,507-509,516` | source-verified | Effective | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | Exposed | PASS |
| `get_machinery_status` exposes separately | `registry/machinery.ts` | source-verified | Observable | PASS |

**Full trace:** catalog → `parseEquipmentCatalog:177` → state machinery → `get_machinery_status`. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
