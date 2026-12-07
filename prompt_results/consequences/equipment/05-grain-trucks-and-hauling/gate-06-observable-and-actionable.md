# Gate 6 — Observable and actionable

| Field | Value |
|---|---|
| Public tool/action | `get_machinery_status`, haul/order status, market channel status |
| Engine symbols | `HaulLoadGateCode` (`OK`, `NO_CAPABLE_EQUIPMENT`, `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`), `TRAILER_CARRYOVER_BLOCKED` with `enablingTool = TRAILER_CLEANOUT_ENABLING_TOOL`, `HAUL_QUANTITY_REDUCED` |
| Enabling tool | cleanout, `haul_load`, `repair_machine`, `refuel` |
| Evidence class | source-verified |

Assessment: passes. Refusals carry specific codes and the trailer block names its resolving tool (`crop-haul.ts:530-536`).
