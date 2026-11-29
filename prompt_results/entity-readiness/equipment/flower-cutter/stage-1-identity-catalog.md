# Stage 1 — Identity, catalog and discovery

**Entity:** `flower_cutter` · **Verdict: Partial (FC-01, FC-02)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Exactly one catalog entry | `equipment.json:741-766` | source-verified | Exposed | PASS (FC-02 premise stale) |
| `cut_flowers` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:29` | source-verified | Exposed | PASS |
| Display name/rate vs prompt | "Flower cutting bar and bunching wagon", 2.5 ac/h (`:742,750`) | source-verified | Documentation | PARTIAL (FC-02) |
| Provider-visible machinery tool | `machinery.ts#machineryToolEntries` | source-verified | Exposed | PASS |
| `cut_flowers` schedulable / specialty | `work-orders.ts:17-46`; `index.ts:235-255` | source-verified | Reachable | FAIL (FC-01) |

**Full trace:** catalog → `parseEquipmentCatalog:177` → `machineryToolEntries` → `get_machinery_status`. **Gates:** Reachable/Documentation PARTIAL. **Findings:** FC-01 (High), FC-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
