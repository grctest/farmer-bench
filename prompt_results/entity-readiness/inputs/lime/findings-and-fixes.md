# Findings and fixes - lime

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| L-8 | Medium | `LIME_AGRONOMIC_WINDOW_CLOSED` is unregistered, so it classifies as a harness error. | Register it in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and `#DOMAIN_REJECTION_CODES`. | Positive: an out-of-window booking is a domain rejection. Negative: a valid booking unaffected. |
| L-2 | Low | No lime-order inventory reservation. | Reserve tonnage at booking or document the risk. | Positive: two bookings cannot oversell stock. Negative: single booking unchanged. |
| L-1 | Low | Surface-then-incorporate pH credit is a 30% curve; verify it is disclosed. | Publish the pending-incorporation state on the field read. | Positive: agent sees the pending state. Negative: incorporated field unchanged. |
| L-3 | Low | Ton unit is not resolved end to end. | Normalize the unit at purchase and application. | Positive: one unit authority. Negative: no silent conversion. |
| L-6 | Low | Economics not evidenced. | Add a lime-payback lens. | Positive: limed arm outyields the acidic control. Negative: over-limed arm is capped. |

## Not re-reported (resolved in current source)
Lime is gated by the spreader kit, hopper capacity and pH ceiling; ton inventory is consumed and the posting is balanced.
