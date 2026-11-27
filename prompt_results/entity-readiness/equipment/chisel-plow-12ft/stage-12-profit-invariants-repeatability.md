# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable.** A fixed-seed 365-day dispatcher run was not authorized, so no runtime success, profitability or terminal-state claim is made. Source arithmetic does establish one defect that invalidates a naive profitability argument (CP12-001) and one that makes per-year accounting non-durable (CP12-013).

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 365 days = 1460 ticks, four phases | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `engine/clock.ts#PHASE_WINDOWS` | source-verified | Reachable | Pass |
| `runTick` runs every system and asserts invariants | `engine/tick.ts#runTick:80`, `#CANONICAL_SYSTEM_ORDER:26`; `state/invariants.ts#assertStateInvariants:89` | source-verified | Settled | Pass (source) |
| Single ledger, cash/NAV reconciliation | `ledger.ts#postLedgerEntry:132`, `#assertLedgerBalanced`; `scoring.ts#scoreFarmRun:813`, `#reconcileNavBreakdown` | source-verified | Settled | Pass (source) |
| Machinery/finance Night systems are in the canonical order | `tick.ts:26`; `engine/systems.ts#createStandardSystems`, `#standardSystemNames` | source-verified | Executed | Pass (source) |
| Second year preserves condition/residue/compaction state | state is persisted in `machinery.machines`/`fields`; year index gates on `clock.yearIndex` | source-verified | Durable | Partial (CP12-013) |
| Repeatable no-fault fixed-seed run | requires an actual dispatcher probe | none executed | Repeatable | **Not verifiable** |
| Entity-level profitability | requires a plow-only 365-day cost/benefit run | committed-artifact reference is whole-farm | Economic | **Not verifiable** |
| Source-derivable NAV mint invalidates unqualified profit claims | `machinery-logistics.ts:64-74`; `dispatcher.ts:775-793` | source-verified | Economic | **Fail (CP12-001)** |

## Full trace

- **Public tool/action + schema.** The persona would use `buy_machine` or `lease_machine`, `start_work_order`/`activate_work_order` with `operation:'till'`, `refuel`, `calibrate_equipment`/`configure_machine`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `sell_machine`/`list_machine_auction`→`settle_machine_auction`. All schemas admitted as traced in stages 1–11; no depth/pass argument exists (stage 4).
- **Registration/availability predicate.** All stage tools are in `TOOL_REGISTRY` once, phase-gated M/A/E (maintenance E), with machinery dry-run wrapping; `availableToolsForState` admits them in the canonical opening (no domain prerequisite).
- **Dispatcher path.** `invokeTool` (`:798`) → `validateToolArgs` → `normalizeToolArgKeys` → handler, with round budgets, idempotency (`idempotencyKey:775`) and transcript recording. No probe executed.
- **Handler → engine mutation.** Purchase/applyEffects, work-order create/activate/progress, completion soil writes, wear/service/repair/lay-up/auction handlers as traced per stage. The one source-derivable repeatability exploit is the repeatable no-kind calibration condition gain (CP12-001).
- **Scheduler/Night caller.** `runTick` (`tick.ts:80`) advances the clock, runs `CANONICAL_SYSTEM_ORDER` systems including scheduler, machinery and finance Night passes, then asserts invariants; `endPhase`/`snapshot` (`facade.ts`) persist each phase. `machineryLeaseNight` (`obligations-night.ts:335`) settles lease rent but never returns the asset (CP12-006).
- **Persisted state + invariants.** `FarmState` core + optional seams (`state/types.ts#FarmState`), canonical envelopes (`state/canonical.ts`), snapshot hashing (`facade.ts#stateHash`), ledger watermark verification (`persistence/snapshot-storage.ts`), and the invariant hub (`invariants.ts:89`) all source-verified. No runtime replay performed.
- **Observation/alert.** `buildObservation` (`observe.ts:1669`) publishes machine status, field moisture/trafficability, alerts/deadlines and enabling tools; observation is rebuilt per round by the provider loop (committed design in `tools.md`, not re-probed).
- **Ledger/NAV settlement.** `postLedgerEntry` and `scoreFarmRun` are single authorities; `environmentalQualityBreakdown` prices soil compaction and other quality signals; the machinery bucket sums `resaleValueCents`. No NAV result is claimed because no run was executed.
- **Evidence class:** source-verified for all structural claims; the published 365-day profit figures are committed-artifact only; no runtime-probed claims.

## Reconciliation that can be done from source (not a profit proof)

- Outflows with live posts: purchase 1,400,000¢ new or 735,000¢ used (or 31,500¢/mo lease), tractor diesel at 120+15¢/L with bulk tiers and a 5 L reserve, maintenance `machineMaintenanceCostCents` at settlement (not the preview), repair quote/downtime, 8,500¢ lay-up, auction commission 3% + 15,000¢ transport, 7,500¢ relist.
- Inflows/benefits with live state: residue incorporation, compaction relief, failed-stand clearing and replant enablement, NAV from `resaleValueCents` and soil-quality buckets.
- No source-arithmetic proof exists that these net positive for the plow on seed 3 (or any seed); the scripted-driver reference covers a whole farm and is not an entity-level counterfactual. The free-condition path (CP12-001) means any measured "profit" that omits it is not trustworthy until that defect is fixed.

## Gaps carried forward
CP12-001, CP12-006, CP12-013. See `findings-and-fixes.md` and `verification.md` for the explicit not-executed list.
