# Stage 5 — Job wiring

**Verdict: Works, but enforcement is post-completion, not mid-job.**

**Design intent.** `lat.md/crop-operations.md` expects spray efficacy and breaches to settle inside the work-order loop; the prompt asks whether stops are enforced in the actual spray loop.

**Source-verified trace (S).**
- `crop-operations.ts#completeSprayWorkOrder` (call block `:835-930`) is the live job loop: it computes `driftFactor` (`:685-703`), `ticketMultiplier` (`:851-854`), `stopWeather` (`:855-862`) and `priceSprayStopBreach` (`:863-872`), then either uses the breach-routed state or applies `applySprayDriftComplaints` (`:876-886`), posts the penalty ledger (`:905-929`) and returns `priced` (`:958`).
- `crop-interventions.ts:294,327` applies deposition and records complaints for intervention sprays.
- `crop-operations.ts:961` onward handles cross-load sprayer residue, so hygiene survives settlement.

**Runtime probe (R).** No stateful work-order invocation (no `bun`); helper-level breach detection was probed in stage 2.

**What works / gaps.** The stop rule is genuinely inside the spray completion path — not a dead helper. Gap: there is no `pause_spray` work-order action, so an agent that discovers rain/wind mid-job cannot halt; it can only avoid completing the order until conditions clear. `work-order-planning.ts` publishes weather pauses for *other* operations but not spray stops.

**Fix.** Add a spray-specific weather pause with a recheck at completion (Medium: `engine/scheduler/work-orders.ts`, `tools/registry/field-work.ts`), mirroring `workOrderResumePriority`/`autoResumeAllowed` in `engine/engine-support.ts` that resume only on a weather pause with an open window.
