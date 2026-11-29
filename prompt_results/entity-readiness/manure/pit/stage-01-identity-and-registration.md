# Stage 01 — Identity and registration

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MANURE_STORAGE_KINDS.pit` = 12,000¢ overflow | `manure-storage.ts:85-89` | source-verified |
| Capacity rate 1.2¢/kg | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit:312` | source-verified |
| `MAX_MANURE_FACILITIES = 12` enforced | `:102,355` | source-verified |
| `manage_manure action:register` exposed | `tools/registry/manure-storage.ts:32,49-74` | source-verified |
| `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` do not key `pit` | `manure-application.ts:37`; `waste-system.ts:552` | **M-06** — source-verified |

**Trace:** `TOOL_REGISTRY` → `manage_manure` → `registerManureFacility` → cash pay + `FieldState`/`extendedSystems.manureStorage` → `assertManureStorageState`. Duplicate id, cap, insufficient cash reject specifically.

**Findings:** [M-06](../findings-and-fixes.md).
