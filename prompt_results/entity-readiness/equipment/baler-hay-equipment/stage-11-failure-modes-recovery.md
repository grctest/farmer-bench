# Stage 11 — Failure modes and recovery

Scope: the ten enumerated guard paths and their rejection codes, retry/idempotency, non-destructiveness. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: most rejection codes are specific and early-return before mutation; three advertised rejection classes (combustion, full storage, underpowered tractor without attachment arg) are missing or conditional.
- Economic result: contractor baling is the one paid path that fails open with no output (BALER-002).

## Evidence matrix

| Failure mode | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Underpowered tractor | source-verified | `checkMachineConfigure` → `IMPLEMENT_INCOMPATIBLE` with hp reason `machinery.ts:483-497`, surfaced by `configure_machine`/activation; skipped when `attachmentId` omitted (BALER-001) | partial |
| Wet / rained-on windrow | source-verified | `baleForage` `PREREQUISITE` `forage.ts:461-465`; `FORAGE_BALE_BLOCKED` notice retains windrow `:562-580,650-659` | pass (but fuel/wear already charged — BALER-019) |
| Untrafficable field | source-verified | scheduler pause `reason: 'field not trafficable'` `scheduler/index.ts:549-566` | pass |
| Missing operator | source-verified | `NO_OPERATOR` `tools/registry-work-order-activation.ts:101-103,150-157` | pass |
| Combustion-risk bales | committed-artifact intent vs source | no combustion code anywhere | **fail** (BALER-003) |
| Grounded / broken baler | source-verified | `MACHINE_OUT_OF_SERVICE` `activation.ts:118-128`; `machineGrounded` `machinery.ts:401-403` | pass |
| Failed cold start | source-verified | `coldStartFailureRisk` `machinery.ts:997-1004`; `coldStartRiskPct` notice; winter-grade recovery `machinery-logistics.ts:243-261` | pass |
| Rejected repair | source-verified | `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` before posting `machinery-repair.ts:45-199` | pass |
| Full storage | committed-artifact intent vs source | no capacity gate in `baleForage` (`forage.ts:448-560`); `storageCapacityAvailable` only in `tools/registry/storage.ts` | **fail** (BALER-010) |
| Failed auction | source-verified | `reserve_not_met` + `relistFeeCents` in `machinery-auction.ts:199-220`; relist handler `:321-428` | pass (fee timing nuance BALER-018) |
| Retry / idempotency | source-verified | content-addressed key in `runner/dispatcher.ts:774-867`; work-order state machine refuses re-activation of active/queued/reserved orders (`activation.ts:104-106`) | pass |
| No rejected job creates bales/cash | source-verified partial | handler early returns precede mutation for own-baler paths; `hire_contractor` charges cash with zero bale effect (BALER-002) | partial |

## Full trace

- **Public tool/action + exact schema** — `activate_work_order`, `manage_forage schedule/schedule`, `repair_machine`, `refuel`, `lay_up_machine`, `settle_machine_auction` (schemas via fallback JSON keys enumerated in stages 2–10) [source-verified].
- **Registration / availability predicate** — all registered once; phase `M/A/E`; `hire_contractor` additionally gated by `externalLaborAllowed` (`tools/registry.ts:510-512`) [source-verified].
- **Handler** — early returns with specific codes listed in the matrix [source-verified].
- **Engine mutation** — mutations occur only after validation in each handler; rejected calls return the original `state` reference [source-verified].
- **Scheduler / Night caller** — paused orders resume via `autoResumeDecision` (`scheduler/carry-over.ts`) and `get_night_resume_plan` (`tools/registry/scheduler.ts:1236`); observations name enabling tools [source-verified].
- **Persisted state + invariants** — `NoticeState` ids deduplicated by `uniqueNoticeId` (`core/ids.ts`); work-order status transitions validated in `scheduler/work-orders.ts` [source-verified].
- **Observation / alert** — `buildObservation` work-order alerts and paused-machine recovery hint (`lat.md/tools.md:21-24`); `forageAlerts` (`forage.ts:768-815`) [source-verified].
- **Ledger / NAV settlement** — rejected handlers post nothing; blocked bale order still incurs previously posted fuel/wear (BALER-019) [source-verified].
- **Exact source symbols** — `checkMachineConfigure`, `machineGrounded`, `coldStartFailureRisk`, `repairDowntimeDays` (`machinery.ts`); `forageBaleBlockedNotice`, `baleForage` (`forage.ts`); `invokeTool` idempotency (`runner/dispatcher.ts:798-867`); `reserve_not_met` (`tools/registry/machinery-auction.ts:199-220`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | guard tools registered once [source-verified] |
| Reachable | Pass | codes reachable through state predicates |
| Executed | Partially | contractor paid path fails open; wet bale charges before guard |
| Effective | Partially | three missing/conditional guards |
| Observable + recoverable | Pass | specific codes, notices, enabling tools [source-verified] |
| Settled + durable | Pass | no double posting on retry [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-001 (Critical), BALER-002 (High), BALER-003 (Critical), BALER-010 (Medium), BALER-019 (Medium). See `findings-and-fixes.md`.
