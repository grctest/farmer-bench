# Stage 10 — Interaction with sale channels and the false-sale guard

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Donation path separate from sale channels | `src/farmbench/tools/registry/community.ts:1195-1369` | source-verified |
| `trade_with_neighbour` can sell to food bank | `src/farmbench/tools/registry/community.ts:726-756` | source-verified |
| `buildSettlementTicket` not invoked by donation | `src/farmbench/tools/registry/community.ts:1195-1369` | source-verified |
| Lot cannot be both sold and donated in one handler | inventory checks per handler | source-verified |

## Complete trace

- `donate` never calls `sellSpotLot`/`buildSettlementTicket`; a donated lot is debited and a non-cash record persisted.
- `trade_with_neighbour` has no kind gate, so the same neighbour can receive a cash sale (FB-01/NB-01).
- There is no cross-handler "already donated" guard beyond inventory quantity — the false-sale boundary is not enforced at the neighbour level.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Clean separation inside `donate` — yes. Neighbour-level separation — no (FB-01).

## Findings raised here

- FB-01 (High), NB-01 (Medium).
