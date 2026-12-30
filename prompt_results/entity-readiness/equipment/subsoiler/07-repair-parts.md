# Stage 7 — Repair and parts

**Stage verdict: Fully functional** — `repair_machine` quotes from the current
NAV-consistent basis, takes calendar downtime (2/4 days + 0/2/5 parts delay,
less express/yard), gates yard repair on skill and crew hours, is idempotent
and blocks till work while the unit is down.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Quote | `engine/machinery.ts#repairQuoteCents` | `resaleValue × gain / 100`, express ×1.5 | source-verified |
| Dealer basis | `engine/machinery.ts#dealerRepairQuoteCents` | current realistic/condition resale (leased on condition basis) | source-verified |
| Downtime | `engine/machinery.ts#repairDowntimeDays` + `repairPartsDelayDays` | base 2 (gain ≤20) or 4 (else) + 0 stock / 2 ordered / 5 peak − 1 express − 1 yard, min 1 | source-verified |
| Quote record | `engine/machinery.ts#machineRepairQuote` | `partsCents + labourCents` is the `repairs` debit; yard halves labour and adds the spare part; persists `resumeWorkOrderIds` | source-verified |
| Tool | `tools/registry/machinery-repair.ts#repairToolEntries` → `repair_machine` | closed schema: machineId, conditionGain 1–100, vendor dealer/yard, workerId, express | source-verified |
| Yard gate | `repair_machine` handler | requires a stocked `spare-parts` lot, a hand with `skill ≥ 0.5`, 4 crew hours (`REPAIR_YARD_LABOUR_HOURS`), half cash; refusals `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `OPERATOR_EXHAUSTED`, `NO_OPERATOR` | source-verified |
| Rejection safety | handler | all checks return the original state before any condition, cash or inventory write; a repeated settlement returns `ALREADY_SETTLED` via `repairLedgerOnceKey` | source-verified |
| Down state | handler | sets `outOfService`, `readyTick` from `readyTickAfterDays`, `repairTimeDays`, `partsStatus`, `repairVendor` | source-verified |
| Unavailable while down | `machine-capability.ts#machineCapabilityVerdict` + scheduler dispatch | a subsoiler with `outOfService` or condition < 40 refuses/pauses with `MACHINE_OUT_OF_SERVICE` | source-verified |
| Completion | `engine/machinery-system.ts#completeReadyRepairs` | resumes exactly `repairResumeWorkOrderIds` when the ready tick passes | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants` | runs at dispatcher post-invoke | source-verified |

## Trace

1. **Exposed** — `repair_machine` is provider-visible (M/A/E).
2. **Reachable** — the agent reads `get_machinery_status` (condition,
   `outOfService`, `readyTick`), then calls `repair_machine`.
3. **Executed** — the handler validates, resolves vendor/worker/parts, builds
   one `machineRepairQuote`, checks the once-key and posts the balanced
   entry.
4. **Effective** — the subsoiler comes back at the restored condition only
   after the downtime; while down, activation refuses with
   `MACHINE_OUT_OF_SERVICE`; a 20-point gain on a fresh 3,000,000¢ residual
   basis quotes `3,000,000 × 20 / 100 = 600,000¢` (dealer), or 300,000¢ + the
   part cost at a qualified yard.
5. **Observable** — the result carries `downtimeDays`, `repairQuote`,
   `valueGainCents`, `netNavCents`, `partsStatus`; `get_machinery_status`
   shows the down window.
6. **Settled** — `repairs` debit = `partsCents + labourCents`; `cash` credit =
   labour (and the inventory credit = parts for yard); condition and resale
   recompute once; the once-key blocks any replay.
7. **Repeatable** — the ready tick resumes the paused till order; a second
   repair on the same condition set is refused or settles once.

## Notes

- A repair at a full-condition machine returns `MACHINE_AT_FULL_CONDITION`;
  an in-progress job returns `REPAIR_ALREADY_PENDING`.
- The subsoiler's own condition is not a barrier to repair; condition ≤0 and
  out-of-service machines are repairable.
