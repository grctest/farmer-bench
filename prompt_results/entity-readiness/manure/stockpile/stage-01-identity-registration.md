# Stage 01 — Identity and registration

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `MANURE_STORAGE_KINDS.stockpile` = 8,000¢ overflow | `manure-storage.ts:88` | source-verified |
| Capacity rate 0.4¢/kg (cheapest) | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile:314` | source-verified |
| `MAX_MANURE_FACILITIES = 12` enforced | `:102,355` | source-verified |
| `manage_manure action:register` exposed | `tools/manure-storage.ts:32,49-74` | source-verified |
| Three tables distinct | `manure-application.ts:37`; `waste-system.ts:552` | **M-06** — source-verified |

**Trace:** `TOOL_REGISTRY` → `manage_manure` → `registerManureFacility` → cash pay + state → invariant. Duplicate/cap/cash rejections are specific.

**Findings:** [M-06](../findings-and-fixes.md).
