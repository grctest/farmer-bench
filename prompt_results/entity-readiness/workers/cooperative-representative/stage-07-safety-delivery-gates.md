# Stage 7 — Safety and compliance analogue: delivery and food-safety gates

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbourSaleBlock` food-safety gate | `src/farmbench/engine/community.ts:325-379` | source-verified |
| Severe moisture gate in co-op delivery | `src/farmbench/tools/registry/community.ts:468-487` | source-verified |
| Grade/shrink/drying ticket math | `src/farmbench/tools/registry/community.ts:550-577`; `engine/elevator.ts#buildSettlementTicket` | source-verified |
| Delivery obligation persisted in `scheduled` | `src/farmbench/tools/registry/community.ts:492-520,650-653` | source-verified |

## Complete trace

- Delivery checks withdrawal/traceability/residue/unsound lot (`neighbourSaleBlock`), severe moisture gate, and uses `buildSettlementTicket` for shrink/drying; caller grade/price ignored.
- Booking is consumed on conforming delivery; `deliveryWindowStandingDelta` reflects missed windows.
- Rejected lot does not become cash — all gates precede `sellSpotLot`.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Grade/moisture/residue gates — yes. Quality failure produces real rejection, not log line — yes. Rejected lot becomes no cash — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
