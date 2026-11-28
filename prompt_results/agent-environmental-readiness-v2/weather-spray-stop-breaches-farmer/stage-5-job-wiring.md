# Stage 5 — Job wiring

**Verdict: works, but enforcement is post-completion, not mid-job.** **[source-verified]**

**Design intent.** `lat.md/crop-operations.md` expects spray efficacy and breaches to settle inside the work-order loop; the prompt asks whether stops are enforced in the actual spray loop.

**Current source trace.**
- `crop-operations.ts#completeSprayWorkOrder` (~835-958) is the live job loop: it computes `driftFactor` (~685-703), `ticketMultiplier` (~851-854), `stopWeather` (~855-862) and `priceSprayStopBreach` (~863-872), then either uses breach-routed state or applies `applySprayDriftComplaints` (~876-886), posts the penalty ledger (~905-929) and returns `priced`.
- `crop-interventions.ts:294,327` applies deposition and records complaints for intervention sprays; cross-load sprayer residue is handled later in `crop-operations.ts`.
- A source-wide search finds no `pause_spray`/`resume_spray` tool; the stop rule is referenced only at completion and in the read-only status tool. **[source-verified]**

**What works / gaps.** The stop rule is genuinely inside the spray completion path, not a dead helper. Gap: no spray weather-pause action exists, so an agent discovering rain/wind mid-job cannot halt; it can only avoid completing the order until conditions clear.

**Fix (Medium).** Add a spray-specific weather pause with a recheck at completion (`engine/scheduler/work-orders.ts`, `tools/registry/field-work.ts`), mirroring the auto-resume weather-pause rule used for other operations.
