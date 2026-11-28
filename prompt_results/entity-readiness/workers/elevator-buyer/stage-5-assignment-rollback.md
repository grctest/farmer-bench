# Stage 5 — Task assignment, review and delegation

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sale validates lot/slot/counterparty | `src/farmbench/tools/registry/logistics.ts:625-636`; `advanced-systems.ts:541-636` | source-verified |
| `ORG_OWNER_ID` binding authority | `src/farmbench/tools/registry/community.ts:184-191` | source-verified |
| Alias normalization | `src/farmbench/tools/registry.ts:306-310` | source-verified |
| Caller price/grade ignored | `src/farmbench/tools/registry/advanced-systems.ts:611-664` | source-verified |

## Complete trace

- `settle_negotiated_sale` validates session/lot/quantity/price band/standing before `sellSpotLot`; rejection leaves state unchanged.
- Slot booking validates hours/slots and capacity before consuming a booking (`logistics.ts:1195-1206`).
- Authority default gap is shared with community tools (CR-02/FB-03 analogue); buyer sale itself derives terms from engine state.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Rejected delivery rolls back — yes. Aliases normalize — yes. No caller price/grade override — yes.

## Findings raised here

- EL-03 (Low) (admission source), EL-04 (Low) (ticket id).
