# Stage 4 — Carry-over

Verdict: **Fully functional (source-verified; remediated and unit-tested 2026-12-31; full 365-day runtime not re-probed)**

Resume reads, resume gates and manual resume are wired to the real re-validation
state machine, and standing rules/assets persist across carries. The advertised
"stale orders cancel with priced sunk cost" seam is dead: every cancel decision
returns `sunkCostCents: 0`, so `applyResumeCancel` posts no ledger cost (F-02).

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| `get_work_order_resume` | `scheduler.ts` order 43, domain `scheduler`, phase `*`, `readOnly: true`; evaluates one paused order against real state; reports `allowed`, `action`, `decisionCode`, `reason`, `sunkCostCents`, `autoCancelPausedDays` | `scheduler.ts` line 1181 → `carry-over.ts#autoResumeDecision` line 658 | source-verified |
| `set_resume_conditions` | `scheduler.ts` order 44, phase `M/A/E`; sets/clears the closed gate set `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`; parser rejects unknown/out-of-range keys | `scheduler.ts` line 1255 → `carry-over.ts#setResumeConditions` line 221 | source-verified |
| `resume_work_order` | `scheduler.ts` order 45, phase `M/A/E`; requires `operatorId`, re-checks qualification/availability (`OPERATOR_EXHAUSTED`), refuses caller-observed conditions, then applies the decision | `scheduler.ts` line 1317 | source-verified |
| `activate_work_order` on a paused order | Same `autoResumeDecision` gate before activation; a `cancel` decision calls `applyResumeCancel` | `scheduler.ts` line 420 | source-verified |
| Decision order | Past auto-cancel cap → cancel; smoke/lightning/trafficability → hold; closed window → cancel; plow hold; `paused_operator` never auto-resumed; resume gates; operator availability; resume | `carry-over.ts#autoResumeDecision` lines 658–760 | source-verified |
| Pause caps | `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21`; `isPastAutoCancelThreshold` is the single comparator | `carry-over.ts`; `scheduler/index.ts` | source-verified |
| Night carry-over path | `createSchedulerSystem` at Night (when `pausedOrderCarryover.enabled !== false`) cancels paused orders at the 21-day cap, releases idle operators/machines, then `applyResumeDecisionPlan` resumes with a free qualified operator or applies cancel | `scheduler/index.ts` lines ~2364–2410 and `#applyResumeDecisionPlan` (line ~2221) | source-verified |
| Standing rules/assets persistence | `automation.rules` and `extendedSystems.automationAssets.assets` are not cleared by pause/cancel/carry-over; the maintenance pass stamps `lastMaintenanceYearIndex`, not the rule layer | `automation.ts#runNightAutomations`; `automation-assets.ts#chargeAutomationAnnualMaintenance` line 471 | source-verified |
| Cancel ledger | `applyResumeCancel` books `losses` debit / `cash` credit only when `sunkCostCents > 0`; emits `WEATHER_WINDOW_CLOSED` notice | `carry-over.ts#applyResumeCancel` line 770 | source-verified |
| Observation | `get_work_order_resume` read; `RESUME-CANCEL-<year>-<day>-<id>` notices; paused orders visible via `get_work_orders` and the asset watch | `carry-over.ts`; `observe-views.ts#projectAssetWatch` | source-verified |
| Invariants | `assertStateInvariants` checks work-order uniqueness and the allocation sequence; paused day/year pairs are validated by the work-order invariant | `state/invariants.ts` line 256; `UNIQUE_ID_COLLECTIONS` (line 1451) | source-verified |

## Full trace

1. **Exposed**: the three carry-over tools are in `schedulerToolEntries`; the
   suspend/resume verbs are phase `M/A/E`, `get_work_order_resume` is `*` and
   read-only. Provider schemas contain `work_order_id`/`order_id`,
   `conditions`, `machine_id`, `operator_id`/`operator`.
2. **Reachable**: no prerequisite; `get_work_order_resume` explicitly returns
   `action: 'not_paused'` for a non-paused order rather than an opaque error.
3. **Executed**: `resume_work_order` and `activate_work_order` both route paused
   orders through `autoResumeDecision`; `applyResumeCancel` cancels the order and
   books any priced cost; `resume` rebinds a qualified operator and activates.
4. **Effective**: operator pauses are never auto-resumed; resume gates are
   re-evaluated against engine-derived observations (`resumeContextFor`), and
   caller-supplied observations are rejected in `resume_work_order`
   (`hasCallerObserved` → `VALIDATION_ERROR`).
5. **Observable and recoverable**: refusals carry specific codes
   (`WEATHER_WINDOW_CLOSED`, `FIELD_NOT_TRAFFICABLE`, `SMOKE_RESTRICTED`,
   `LIGHTNING_WINDOW`, `NO_OPERATOR`, `WORK_ORDER_PAUSED`, `OPERATOR_EXHAUSTED`)
   and where available an enabling tool; the resume read exposes the same decision
   without mutating state.
6. **Settled and durable**: stale cancelled orders are terminal and persisted;
   standing rules and assets remain; the work-order list remains unique.
7. **Repeatable**: repeated pause/resume cycles re-validate each time; the 21-day
   cap cancels deterministically.

## Gate assessment

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass | Three tools registered; correct phase/domain |
| Reachable | Pass | No prerequisite; read path robust |
| Executed | Pass | Real re-validation state machine |
| Effective | **Fail (partial)** | F-02: priced sunk cost never produced; all other gates effective |
| Observable / recoverable | Pass | Specific codes + enabling tools + non-mutating read |
| Settled / durable | **Fail (partial)** | Cancel paths post nothing because sunk cost is always 0 |
| Repeatable | Pass | Cap comparator single-sourced |

## Finding

### F-02 (Medium)

`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` returns
`sunkCostCents: 0` on both cancel branches:

- line 682 — past-cap cancel (`paused N days, past the 21-day cap`),
- line 717 — closed-window cancel (`agronomic window closed while the order was paused`).

`applyResumeCancel` (line 770) is fully wired to post a balanced
`losses`/`cash` entry when `sunkCostCents > 0`, and both the tool handlers and
`scheduler/index.ts#applyResumeDecisionPlan` pass `decision.sunkCostCents` through,
but no decision ever produces a non-zero value (confirmed by searching
`sunkCostCents` across `src/`: only constants 0 and the posting helper).

The scheduler comment says "Cancellations book their sunk cost", which is currently
untrue. This is the gap against the audit's "stale orders cancel with priced sunk
cost" expectation.

**Fix**: persist the pre-paid input basis on the order (for example a
`WorkOrderState.sunkCostCents` stamped when a seed/fertilizer lot is charged at
dispatch) and return it from both cancel branches, or compute it from the completed
ledger/posting memos keyed by the order id. Regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

### F-04 (Low, schema)

`get_work_order_resume`'s description states "legacy pausedKind/windowOpen input
stays supported", but the generated read-tool schema keeps only the narrowed read
arguments; `pausedKind` and `windowOpen` are absent from `inputSchema` and
`validationInputSchema`, so the Ajv `additionalProperties: false` validation
rejects them before the handler's legacy branch runs.

## Post-remediation status (2026-12-31)

F-02 and F-04 are implemented and verified:

- Both cancel branches book `max(RESUME_CANCELLATION_FEE_CENTS, retained seed
  basis)`; a worked plant order books its persisted seed basis once and a
  zero-progress order still refunds the seed settlement while booking the fee.
- `get_work_order_resume` now exports and validates `pausedKind` and
  `windowOpen`; the legacy branch returns `{ allowed: false }` without a
  validation error.

The original finding text above is preserved as the pre-remediation snapshot.
