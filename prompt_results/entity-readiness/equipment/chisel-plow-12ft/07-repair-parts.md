# Stage 7 — Repair and parts

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Quote authority | `repairQuoteCents` (`engine/machinery.ts:1090`), `machineRepairQuote` (`:1191`) | dealer and yard quotes from the same condition basis; yard labour at half cash plus spare-parts value | source-verified |
| Parts delay | `repairPartsDelayDays` (`:1045`) | 0 in stock; 5 at peak season (days 110–150, 270–310); 2 otherwise | source-verified |
| Downtime | `repairDowntimeDays` (`:1059`) | base 2 days for ≤20 condition gain, 4 days above; +parts delay; −1 express; −1 yard | source-verified |
| Express | `repair_machine` express flag | ×1.5 quote, −1 day downtime | source-verified |
| Yard eligibility | `repair_machine` (`tools/registry/machinery.ts`) | requires a spare-parts inventory lot, an employed worker with `skill >= 0.5`, and 4 crew-hours; consumes the lot | source-verified |
| Rejection safety | handler validation order | invalid vendor / missing parts / low skill / no cash return a code and leave state unchanged; no ledger entry | source-verified |
| Out-of-service state | `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds` | persists downtime and resumes paused orders when available | source-verified |
| Cannot till while broken | `machineCapabilityVerdict` (`scheduler/machine-capability.ts`) checks `outOfService` / condition | till order refused/paused while broken or grounded | source-verified |
| Once-only ledger | repair posting keyed by machine/clock once key in the handler | one debit pair; a replay cannot double-charge | committed-artifact (`equipment-chisel-plow-12ft.test.ts` yard repair) |

## End-to-end trace

1. **Exposed** — `repair_machine` and `repair_structure` are provider-visible in
   `repairToolEntries` (`tools/registry/machinery-repair.ts`), domain
   `machinery`; `get_machinery_status` publishes `repairTimeDays`,
   `repairVendor`, `readyTick` and `partsStatus`.
2. **Reachable** — the agent reads a broken/grounded plow from the status tool,
   calls `repair_machine` with `vendor: dealer` and the current condition, and
   receives a quote and downtime. A yard repair additionally needs an owned
   spare-parts lot and a qualified employed worker.
3. **Executed** — the handler computes `machineRepairQuote`, checks cash/parts/
   skill, computes `repairDowntimeDays`, sets `outOfService: true`,
   `readyTick = clock.ticks + downtime × 4`, deducts parts, sets the repair
   completion notice and resumes eligible paused work orders when the ready
   tick arrives. `checkMachineConfigure`/`machineCapabilityVerdict` refuse work
   while `outOfService` is true.
4. **Effective** — a 20-point heal at condition 80 costs the dealer 20 % of the
   recomputed resale (or half cash + parts in a yard) and removes 2–4 days plus
   parts delay. The plow's condition is raised on completion, resale is
   recomputed, and its grounded state clears.
5. **Observable** — `outOfService`, `readyTick`, `repairTimeDays`,
   `partsStatus` and `repairVendor` are published; the completion notice says
   when the machine is ready.
6. **Settled** — each successful repair posts one `repairs`/`cash` debit pair
   or one `cash` debit plus an inventory credit for parts; the condition change
   is written once. A rejected repair returns a specific code and mutates
   nothing.
7. **Repeatable** — repeated repairs re-use the same quote authority; downtime
   and parts delay re-evaluate per job.

## Notes and gaps

- No chisel-plow-specific repair defect was found. `repairDowntimeDays` and
  `repairPartsDelayDays` match the documented 2/4-day and 0/5/2-day bands.
- The spare-parts lot is a generic inventory line, not a plow-specific part
  number; that is consistent with the rest of the machinery catalog.
