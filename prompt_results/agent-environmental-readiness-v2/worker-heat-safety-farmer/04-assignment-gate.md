# Stage 4 — Assignment gate

**Question:** does `evaluateWorkSafety` refuse uncertified assignments, and does `recordSafetyIncident` book a real loss?

**Source-verified — the gate is real but only partly wired; the incident booking is notice-only.**

`src/farmbench/engine/safety.ts#evaluateWorkSafety` (lines 70-99) returns `LABEL_VIOLATION` for `spray` without `sprayer_applicator` and `REGULATORY_BLOCK` when `requiredSafetyCertification` (lines 102-115) demands `wps_handler`, `cdl` or `equipment_training`. Live callers:

- `src/farmbench/tools/registry-work-order-activation.ts:365-391` — for `order.operation === 'spray'`, a missing `sprayer_applicator` returns `NOT_CERTIFIED`, and the pesticide-handling gate returns `REGULATORY_BLOCK`. This is a real pre-activation refusal.
- `src/farmbench/engine/task-assignments.ts#cdlGateForHaul` (line ~300) — for haul/machine transport beyond the CDL exemption, an uncertified operator is refused with `REGULATORY_BLOCK`.

**Dead seam:** `requiredSafetyCertification` maps `equipment_operation → equipment_training`, but no live caller passes `task: 'equipment_operation'`. The only occurrences outside `safety.ts` are re-exports in `public/engine-operations.ts` / `public/engine.ts`. So generic equipment operation is not actually gated.

**`recordSafetyIncident`:** `src/farmbench/engine/safety.ts#recordSafetyIncident` (lines 160-183) increments `state.safety.incidents` and appends a `SAFETY_INCIDENT` notice. It posts **no ledger entry and no cash debit**. Its one live caller is `src/farmbench/tools/registry/operations.ts#binEntry` (denied grain-bin entry, line ~619). Real cash loss from worker injury exists only indirectly, through comp claims in `labor-system.ts:1103-1152`, and through machinery-side `SAFETY_INCIDENT` handling in `machinery-system.ts:543` — neither is caused by the safety tool.

**Verdict:** refusal works for spray and long haul; booking a loss does not. **Fix:** (1) call `evaluateWorkSafety({ task: 'equipment_operation', … })` in `registry-work-order-activation.ts` alongside the spray branch; (2) make `recordSafetyIncident` post a bounded lost-time debit through `postLedgerEntry` (e.g. `professional_fees`/`cash`) using a published cents-per-incident constant, so every recorded incident moves cash.
