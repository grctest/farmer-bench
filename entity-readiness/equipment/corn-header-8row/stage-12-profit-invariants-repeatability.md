# Stage 12 — Profit, invariants and repeatability

This stage asks whether a fixed-seed 365-day year with this header reconciles acquisition/lead-time/fuel/switch/service/parts/storm/18%-mismatch costs against graded corn/sorghum sales, and whether a second season is durable. No dispatcher probe was authorized; all runtime claims are left unverified. Evidence is `source-verified` plus `committed-artifact` for the reference baseline.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | All tools named in earlier stages are registered; `end_phase`/`end_day` advance the clock. |
| Reachable | Pass | `availableToolsForState` and phase windows allow a full season through public tools in principle. |
| Executed | Not verifiable | No fixed-seed dispatcher run was performed. |
| Effective | Partial | Source shows several advertised header costs are not charged (switch hour, header wear, storm/cold, mismatch loss). |
| Observable + recoverable | Pass | Observations carry deadlines, enabling tools and work-order state. |
| Settled + durable | Pass (source) | `runTick` asserts invariants each tick; snapshots hash state; ledger/hash verification on read. |
| Repeatable + economical | Not verifiable | No runtime season; no header-specific profitability measurement; reference seed 3 profit is committed artifact only. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| 365-day horizon | `end_phase`, `end_day`, `sleep_days` | clock tools | phase controller | 4 ticks/day, 1460/year | `runTick` | clock persisted | phase prompts | — | `core/calendar.ts#DAYS_PER_CROP_YEAR/#TICKS_PER_CROP_YEAR`; `engine/tick.ts#runTick:80-103` | source-verified |
| Tick invariants | none (engine) | — | `runTick` → `assertStateInvariants` | state validated each tick | every phase | canonical hash | — | ledger balance guard | `tick.ts:103`; `state/invariants.ts`; `ledger.ts#assertLedgerBalanced` | source-verified |
| Durable header state | `get_machinery_status` | machinery entry | status read | condition/resale/laidUp/floodSafe persist | machinery Night pass | machine seam | condition, resale quote | NAV bucket | `machinery-system.ts:144-376`; `scoring.ts:461-462` | source-verified |
| Header costs in a season | `buy_machine`, `harvest_field`, `repair_machine`, `manage_storage` | entries | costs exist in helpers | switch/wear/storm/cold/mismatch gaps documented | multiple | — | — | cost gaps | findings F-02/F-05/F-08/F-11 | source-verified |
| Scoring / disposal | `scoreFarmRun` (read-only) | — | dual-basis NAV | — | scoring pass | ledger + inventory | `navAudit` | disposal postings | `scoring.ts#scoreFarmRun`, `#computeNav`; `season/attempt.ts#terminalSettlementPosting` | source-verified |
| Reference profitability | no runtime probe | — | — | — | — | `docs/reference/scripted-year-baseline.json` | — | seed 3 +431,722¢ | `validity-evidence.md#Baselines`; `scripts/check-reference-year.ts` | committed-artifact |

## Full trace

1. **Public tool / schema.** Clock advancement and all header tools are registered; no probe was executed.
2. **Registration / availability.** `TOOL_REGISTRY` and `availableToolsForState` as above; night mutations blocked.
3. **Dispatcher.** `invokeToolCore` idempotency/budget/validation (`:881-1180`); batch rollback (`session-snapshot.ts`).
4. **Handler.** Acquisition, harvest, repair, storage and sale handlers form the intended loop; each audited in stages 1–11.
5. **Engine mutation.** Intended reconciliation: 2,200,000¢ purchase or 1,155,000¢ used / 49,500¢ monthly lease + 7-day lead + fuel + operator/switch hours + service + parts + storm damage + 18% mismatch vs graded sales. Source shows missing charges (F-02/F-05/F-08/F-11) and a 6 m / 6 kph capacity default (F-03).
6. **Scheduler / Night.** `runTick` runs canonical system order (`tick.ts#CANONICAL_SYSTEM_ORDER`), machinery/agronomy/scheduler/market/finance passes; year boundary resets crop-year-day-keyed clocks while machine condition/resale persist.
7. **Persisted state + invariants.** Snapshots store hash-chained state; `assertStateInvariants` runs at every tick and on persisted reads; ledger rows verified on read.
8. **Observation / alert.** `buildObservation` rebuilds per round; opportunities/deadlines/enabling tools expose the next action.
9. **Ledger / NAV.** `postLedgerEntry` rejects unbalanced postings; `scoreFarmRun` returns both bases; terminal settlement posts only on forced liquidation.
10. **Evidence class.** Source-verified and committed-artifact; no runtime-probed claim.

## Verdict note

Technical support for a repeatable season is **partial**: state/invariant/persistence seams hold, but several header economics are uncharged. Economic viability is **not verifiable** from source-only; the published reference profit is not a header-specific or AI-agent result, and only seed 3 clears the floor.

## Finding links

F-01, F-02, F-03, F-05, F-11, F-12. See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
