# Stage 1 — Identity and catalog

**Entity:** `skid_loader_blade` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Distinct T1 `construct` catalog entry | `equipment.json:466-491` | source-verified | Exposed | PASS |
| 2.1 m width, 180000/90000/4800¢, 0-day lead | `equipment.json:473,480-482,489` | source-verified | Effective | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | Exposed | PASS |
| `get_machinery_status` exposes separately | `registry/machinery.ts` | source-verified | Observable | PASS |

**Full trace:** catalog → `parseEquipmentCatalog:177` → state machinery → `get_machinery_status`. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
