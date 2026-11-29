# Stage 1 — Identity and catalog

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Distinct T1 `construct` catalog entry | `equipment.json:439-464` | source-verified | Exposed | PASS |
| 1.8 m width, 150000/75000/4000¢, 0-day lead | `equipment.json:446,453-455,462` | source-verified | Effective | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | Exposed | PASS |
| `get_machinery_status` exposes separately | `registry/machinery.ts` | source-verified | Observable | PASS |

**Full trace:** catalog → `parseEquipmentCatalog:177` → state machinery → `get_machinery_status`. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
