# Stage 8: Repair and parts

**Stage verdict: Fully functional.** Evidence classes: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` with hand-written closed schema admitting `machineId`, `conditionGain`, `vendor`, `workerId`, `express` (`machinery-repair.ts#repairToolEntries`, line 53). |
| Reachable | PASS | Dealer path is cash-only; yard path requires an employed skilled worker, stocked part and crew hours; both price from state. |
| Executed | PASS | One quote authority (`machineRepairQuote`) prices the displayed quote and the ledger posting; idempotent settlement key blocks a second charge. |
| Effective | PASS | Parts 0 dealer / stocked yard part, 5 peak / 2 baseline delay; downtime 2 or 4 days, express 1.5× cash and −1 day, yard half cash with skill ≥ 0.5 and 4 h. |
| Observable and recoverable | PASS | Rejected quote consumes nothing; `repairQuoteBreakdown` and `publishedQuoteCents` disclose basis; resume ids persisted and rewritten each job. |
| Settled and durable | PASS | `partsCents + labourCents` equals the `repairs` debit; stock credit for parts; post-invoke invariants. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action & schema:** `repair_machine` (`machinery-repair.ts` line 57) at order 46; optional `repair_structure` filtered at order 46.6; `manage_shop` (`shop.ts`) sequences parts and bay throughput.
- **Registration / availability:** spread into `machineryToolEntries` (machinery.ts line 1608) → `TOOL_REGISTRY`; machinery dry-run domain; phase `M/A/E`.
- **Handler:** validates `vendor` (dealer|yard, line 139), applies yard skill gate (line 179, `skill < 0.5` → `NO_OPERATOR`-style refusal) and 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS = 4`, line 40), requires a stocked spare-parts lot for yard (lines 248–259), derives `express` (line 292), reads paused operator-held order ids via `pausedWorkOrderIdsForMachine` (line 303), builds one `machineRepairQuote` (line 309), refuses a replayed settlement key (line 332), posts `repairs` debit / `cash` credit / `inventory` parts credit (lines 423–435), and stamps `outOfService`/`readyTick` with the resume list (lines 376–387).
- **Engine pricing (source-verified, `machinery.ts`):** `REPAIR_EXPRESS_MULTIPLIER = 1.5` (line 994); `repairPartsDelayDays` (line 997) 0 in stock / 5 peak / 2 baseline; `isPeakRepairSeason` (line 1006) days 110–150 and 270–310; `repairDowntimeDays` (line 1011) base 2 if gain ≤ 20 else 4, plus parts delay, minus 1 if express, minus 1 if yard, floored at 1; `repairQuoteCents` (line 1042) = `round(resale × gain/100)` × 1.5 if express; `machineRepairQuote` (line 1129) sets `labourCents` = quote (dealer) or half (yard), `partsCents` = stocked part for yard / 0 for dealer, and `totalCents = parts + labour`.
- **Scheduler / Night caller:** `completeReadyRepairs` (`machinery-system.ts` line 1049) runs in `createMachinerySystem` (line 269) and resumes exactly the persisted `repairResumeWorkOrderIds` via `pausedWorkOrderIdsForMachine`; a rewritten list cannot resume orders a new job never paused; otherwise the scheduler's breakdown recovery applies.
- **Persisted state / invariants:** `condition`, `resaleValueCents`, `readyTick`, `outOfService`, `repairResumeWorkOrderIds`, ledger journal; post-invoke invariants.
- **Observation / alert:** `repairQuote`/`publishedQuoteCents` returned in tool data; `get_machinery_status` downtime readout; enabling tools on skill/parts refusals.
- **Ledger / NAV:** single `repairs` posting keyed by settlement key; no mint on a rejected quote.

## Entity-specific checks

- For the cutter: dealer full/direct and express variants are reachable with an exact schema; yard variant requires skill ≥ 0.5 and 4 crew-hours and a stocked part.
- A rejected quote consumes no cash, parts, hours or condition; restored condition and hours match the quote on the machine's return (`repairMachine` gain is `conditionGainApplied`).
- `repairQuoteCents` uses the NAV-consistent `resaleValueAtCondition` basis (`dealerRepairQuoteCents`, line 1062), so a worn machine's repair cannot compound NAV.

## Findings

None at this stage. Back to the [pack index](README.md).
