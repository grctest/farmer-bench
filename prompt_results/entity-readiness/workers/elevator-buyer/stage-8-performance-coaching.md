# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Slot/hours/standing observed | `src/farmbench/engine/observe.ts#buildObservation`; `competitor-arena.ts#elevatorSlotReport` | source-verified |
| Buyer standing/terms in observation | `src/farmbench/engine/observe.ts:1573,1836` | source-verified |
| `neg-buyer-standard` status/expiry | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-43`; `profiles.json:20-32` | source-verified |
| Autonomy accept/dock/reject/price | `src/farmbench/engine/negotiation.ts:421-470`; `elevator.ts:362-487` | source-verified |

## Complete trace

- Agent reads slot report, standing, status and enabling tools (`schedule_delivery`, `dry_batch`, `regrade`, `make_negotiation_offer`).
- Conforming deliveries improve standing via `recordBuyerSale`; rejected lots do not become cash.
- Hours-vs-slots drift (EL-03) and missing staff identity (EL-01) limit coaching clarity.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing/slots/hours/next action visible — yes. Good dealing improves terms — yes. Autonomy simulated — yes.

## Findings raised here

- EL-01 (Medium), EL-03 (Low).
