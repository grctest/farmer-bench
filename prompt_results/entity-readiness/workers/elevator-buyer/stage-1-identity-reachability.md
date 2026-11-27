# Stage 1 — Identity, role and reachability

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY.elevator`/`elevatorStaff` | `src/farmbench/engine/reputation.ts:18-42` | source-verified |
| spot_elevator "Local elevator spot" + buyer_contact_id | `src/farmbench/catalog/data/markets/markets.json` | source-verified |
| `get_elevator_slots` live foundation entry | `src/farmbench/tools/registry/foundation.ts:167-173,925-932` | source-verified |
| `counterpartyKind` buyer branch | `src/farmbench/engine/negotiation.ts:40-49` | source-verified |
| `buyerStandingKey` folds staff into elevator | `src/farmbench/engine/buyer-standing.ts:24-27` | source-verified |

## Complete trace

- No named staff *person* row exists in `neighbours.json`/`landlords.json` — only the reputation key and `buyer_contact_id` (EL-01).
- `get_elevator_slots` is provider-visible despite living in the `PLACEHOLDER_TOOLS` array: entries have live `invoke` handlers and no `placeholder:true` (`foundation.ts:975-987`).
- `elevatorSlotReport` publishes capacity/booked/available from `state.competitors.elevatorSlots` (`foundation.ts:729-748`).

## §3 specific checks

- `COUNTERPARTY.elevator` is exposed by `get_reputation`.
- The missing named buyer person ID remains a reachability gap (EL-01).
- `counterpartyKind` keeps elevator/buyer distinct from NPC farms.

## Findings raised here

- EL-01 (Medium)
