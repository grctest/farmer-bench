# Stage 01 — Identity and registration

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MANURE_STORAGE_KINDS.lagoon` = 18,000¢ overflow (largest) | `manure-storage.ts:87` | source-verified |
| Capacity rate 0.8¢/kg | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.lagoon:313` | source-verified |
| `MAX_MANURE_FACILITIES = 12` enforced | `:102,355` | source-verified |
| `manage_manure action:register` exposed | `tools/registry/manure-storage.ts:32,49-74` | source-verified |
| Three tables distinct (lagoon not in profile/duty) | `manure-application.ts:37`; `waste-system.ts:552` | **M-06** — source-verified |

**Trace:** `TOOL_REGISTRY` → `manage_manure` → `registerManureFacility` → cash pay + state → `assertManureStorageState`. Duplicate/cap/cash rejections are specific.

**Findings:** [M-06](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-storage.ts#MANURE_STORAGE_KINDS`, `MANURE_PROFILE_BANDS`, `waste-system.ts#WASTE_DUTY_REGULATIONS (distinct tables)`. No dispatcher probe, live provider, `bun test` or full suite was run.
