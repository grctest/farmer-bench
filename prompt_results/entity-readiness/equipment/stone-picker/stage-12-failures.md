# Stage 12 — Failure modes and recovery

**Status: Partially functional.** Most guards are specific and non-destructive, but
several advertised guards are absent or dead, and disabled guards allow a caller to
proceed rather than fail safely.

## Evidence matrix

| Guard | Evidence class | Source symbol | Result |
|---|---|---|---|
| Mud / frozen / forced work | source-verified | scheduler trafficability gate `scheduler/index.ts:723-729`; `weatherWearMultiplier` ×2.5/×1.6/×1.5; forced path with priced wear/fuel | pass |
| Missing / unqualified power unit | source-verified | `checkMachineConfigure` `IMPLEMENT_INCOMPATIBLE` (`machinery.ts:483-509`) only when `attachmentId` supplied; `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `NOT_CERTIFIED` at activation 98-264 | partial (SP-02) |
| Dry tank | source-verified | `pauseWorkOrder(...,'machine refuel — tank dry')`, `FUEL_RESERVE_LOW` at `machinery-system.ts:254-288, 923-951` | pass for fuelled regime only (SP-07) |
| Grounded machine | source-verified | activation 118-128, capability 81-92; **active-order loop lacks the check** (`scheduler/index.ts:567-586`) | partial (SP-09) |
| Overdue service | source-verified | `machineHoursUntilService` readout; `machineryNeglectUpliftPct` raises breakdown odds (`machinery-system.ts:205-214`); no hard refusal | pass (soft gate, as designed) |
| Cold start | source-verified | 0.25 penalty applied to breakdown odds and exposure; alert dead (SP-08); no hard failure/retry | partial |
| Field below stone ceiling | source-verified | no ceiling gate; picking at load 0 is a no-op except young-stand −3% yield | partial (SP-10) |
| Rejected quote / sale | source-verified | `INSUFFICIENT_CASH` returns original state (`machinery-repair.ts:197-199`); `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `NEEDS_RELIST`, `AUCTION_CLOSED` all non-destructive | pass |
| No cash mint / duplicate asset / half-applied pass / stranded order | source-verified | ledger balance + cash invariant (`invariants.ts:697-700`), unique machine/work-order IDs (`invariants.ts:789-845`), `WEATHER_WINDOW_CLOSED` and `enablingTool` on resume-cancel (activation 309-343) | pass |
| `assertStateInvariants` across failure and retry | source-verified | `runTick` validates after every tick (`tick.ts:102-104`); rejected tool results do not commit state (`dispatcher.ts:1169-1179, 1390-1407`) | pass |

## Full trace

- **Public tool/action + exact schema.** all stage 2-11 mutation tools plus
  `activate_work_order`, `resume_work_order`, `repair_machine`, `refuel`,
  `relist_machine_auction`, `get_observation({mode:'delta'})`.
- **Registration/availability.** single registries as traced in stages 1-11;
  `providerVisibleTools` excludes only placeholders (`registry.ts:520-522`).
- **Handler.** rejected paths return the unchanged `state` plus a specific code and,
  where relevant, `enablingTool`: `release_lien` (`machinery.ts:537`),
  `repair_machine`/`activate_work_order` on breakdown pause (`lat.md/tools.md:24`),
  `activate_work_order` on proposed orders (`lat.md/tool-domains.md:29`).
- **Engine mutation.** success paths mutate once; dry-run wrappers
  (`tools/dry-run.ts#withDryRunEntries`) operate on isolated state for machinery
  domain; dispatcher result codes normalized by `canonicalToolCode`
  (`tool-codes.ts`) and mapped to `rejected` for domain rejections
  (`DOMAIN_REJECTION_CODES`, `lat.md/remediation-state.md:44`).
- **Scheduler/Night caller.** `runTick` always validates; Night `applyResumeDecisionPlan`
  (`scheduler/index.ts:1262-1306`) closes a stale window with a sunk-cost booking and
  never auto-resumes an operator pause.
- **Persisted state + invariants.** see stages above; `assertLedgerBalanced` and
  `assertUnique` are the two guards that would catch a mint or duplicate.
- **Observation/alert.** `buildObservation` alerts, deadlines and `pendingInputs`
  (`lat.md/tools.md:21-24`); phase-lock rejections carry `lockedUntilPhase`.
- **Ledger/NAV settlement.** no rejected path posts a ledger leg; sale/cancellation
  post once. Idempotency content hash at `dispatcher.ts:774-792` and cache at 804-867.
- **Exact source symbols.** `runner/dispatcher.ts#invokeTool`, `#idempotencyKey`;
  `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`;
  `engine/tick.ts#runTick`; `engine/state/invariants.ts#assertStateInvariants`;
  `engine/machinery-system.ts#createMachinerySystem`; `engine/scheduler/index.ts#autoResumeDecision` usage.
- **Evidence class.** source-verified; no runtime probe, so no guard is claimed to
  have been exercised at runtime.
