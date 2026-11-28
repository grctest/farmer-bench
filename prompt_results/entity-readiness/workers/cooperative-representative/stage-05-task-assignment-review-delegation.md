# Stage 5 — Task assignment, review and delegation

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `deliver_to_coop` validates counterparty/lot/standing | `src/farmbench/tools/registry/community.ts:381-462` | source-verified |
| `counterpartyKind(COOP_DELIVERY_BUYER_ID)` guard | `src/farmbench/tools/registry/community.ts:429-438` | source-verified |
| `ORG_OWNER_ID` binding authority | `src/farmbench/tools/registry/community.ts:184-191` | source-verified |
| Alias normalization | `src/farmbench/tools/registry.ts:310-316` | source-verified |
| Caller premium/price ignored | `src/farmbench/tools/registry/community.ts:423-428` | source-verified |

## Complete trace

- Delivery validates lot/unit/quantity, co-op membership, wrong-counterparty, blacklist, food-safety and moisture gates before mutating inventory/cash; rollback is state-unchanged on rejection.
- Authority check defaults to owner when `actingAs` omitted (CR-02); no explicit authenticated operator id is required.
- `sellSpotLot` consumes the lot and posts a balanced entry; patronage/cash post once.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Rejected delivery rolls back — yes. Aliases normalize — yes. No caller premium override — yes. Authority — degraded (CR-02).

## Findings raised here

- CR-02 (Medium).
