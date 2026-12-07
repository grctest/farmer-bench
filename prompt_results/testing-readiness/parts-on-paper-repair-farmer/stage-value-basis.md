# Stage: value basis

Design intent: the prompt asks that `fullConditionValueCents` anchors `repairQuoteCents` so a low book value cannot compound NAV.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `repair_machine` tool (`src/farmbench/tools/registry/machinery-repair.ts:267-282`). |
| Reachable | Yes | phase-gated machinery tool. |
| Executed | Yes | charges cash and calls `repairMachine`. |
| Effective | **No** | cash quote uses current resale basis, NAV gain uses the same linear basis. |
| Observable/recoverable | Yes | response reports `publishedQuoteCents`, `valueGainCents`, `netNavCents`. |
| Settled/durable | Yes | `withRecomputedResale` writes condition and resale together (`src/farmbench/engine/machinery.ts:541-554`). |
| Repeatable/economical | **No** | repeating at low condition compounds NAV. |

## Per-stage trace

- **Tool/schema:** `repair_machine` with `machineId`, `vendor`, `express`.
- **Handler:** `publishedQuoteCents = repairQuoteCents(fullConditionValueCents(machine), gain, express)` (`src/farmbench/tools/registry/machinery-repair.ts:267-271`), but `quotedCents = dealerRepairQuoteCents(machine, gain, express)` (`:272-276`).
- **Engine mutation:** `dealerRepairQuoteCents` prices on `resaleValueAtCondition(machine, machine.condition)` (`src/farmbench/engine/machinery.ts:1045-1055`), i.e. `full · condition/100`.
- **NAV effect:** `repairValueGainCents` = `realisticResaleValueCents(new) - realisticResaleValueCents(old)` = `A · full · gain/100` where `A` is the hours/age/used haircut (`:1066-1079`, `:565-580`).
- **Arithmetic:** cost = `full·c·g/10000`; gain = `A·full·g/100`. Net = `full·g/100·(A - c/100)` → positive while `c < 100·A`, and the yard vendor halves the cost (`machinery-repair.ts:279-282`).
- **Observation/alert:** `netNavCents` is reported but positive by construction at low `c`.
- **Ledger/NAV:** cash out is the small quote; machinery NAV rises by the larger gain.
- **Source symbol:** `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`; `src/farmbench/tools/registry/machinery-repair.ts`.
- **Evidence class:** source-verified (arithmetic proof of a NAV pump; no dispatcher run).

## Notes

`shop.openRepairJob` correctly uses `fullConditionValueCents` (`src/farmbench/engine/shop.ts:325-328`), so the shop path does not have this asymmetry. Only the dealer/yard `repair_machine` path does. F-H1.
