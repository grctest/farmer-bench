# Stage 7 — Delivery and food-safety gates

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Severe moisture rejection | `src/farmbench/tools/registry/community.ts:468-487` | source-verified |
| `buildSettlementTicket` shrink/drying | `src/farmbench/engine/elevator.ts:871-935` | source-verified |
| `neighbourSaleBlock` | `src/farmbench/engine/community.ts:325-379` | source-verified |

## Complete trace

- Severe moisture returns `ELEVATOR_REJECTED` with `manage_storage/dry_batch`; blacklist blocks delivery; sale block covers withdrawal/trace/residue/unsound.
- Conforming bushels = delivered minus shrink; patronage accrues only on conforming bushels.
- Grade-adjusted price and premium are returned in delivery data.

## §3 specific checks

- Quality failures produce a refusal or dock, not a log line.
- No lot becomes cash without passing the shared sale gate.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
