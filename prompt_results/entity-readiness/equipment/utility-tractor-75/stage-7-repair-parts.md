# Stage 7 — Repair and parts — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: repair quote and NAV debit helpers | `engine/machinery.ts#repairQuoteCents:855`, `#repairNetNavCents:912` |
| source-verified: downtime 2/4 days, parts 0/5/2, −1 express/−1 yard, floor 1 | `engine/machinery.ts#repairDowntimeDays:824` |
| source-verified: express 1.5×; yard half cash quote + spare-parts lot + skill ≥0.5 worker for 4 crew-hours | `tools/registry/machinery-repair.ts#repairToolEntries` |
| source-verified: value basis prevents NAV compounding | `engine/machinery.ts#realisticResaleValueCents:477` |

## Full implementation trace

**Public tool/action.** `repair_machine` with express/yard alternatives.

**Registration/availability.** Repairs are phase-gated; yard repair requires a spare-parts lot and a qualified worker, otherwise a specific rejection is returned.

**Handler → engine mutation.** `repairQuoteCents` and `repairNetNavCents` derive cash and NAV amounts from the stable full-condition value basis. `repairDowntimeDays` adds parts delay (0 in stock / 5 at peak / 2 otherwise), subtracts 1 for express and 1 for yard, and floors at 1 day. Express costs 1.5×; yard costs half the cash quote and consumes the parts lot and 4 crew-hours of a skill ≥0.5 worker.

**Scheduler/Night.** Out-of-service machines resume at the stamped readiness day; bound orders pause meanwhile.

**Persisted state/invariants.** Cash, NAV, condition, parts inventory and readiness day persist; integer amounts.

**Observation/alert.** Status and rejection data disclose quote, downtime and missing prerequisites.

**Ledger/NAV/settlement.** True cost debits NAV once; no compounding from a low resale basis.

## Conclusion

Repair quotes, parts and downtime are persisted and caller-proof. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
