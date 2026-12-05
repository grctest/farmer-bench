# 107 Findings and fixes (ranked)

Resolved items re-verified and not re-reported: Night wellbeing/injury pass
wired (`advanceOwnerWellbeingTick`/`rollOwnerInjury`, owner-only included),
death consumed by facade tick + operations `runOver`, payroll Night order +
insolvency path wired. All claims source-verified; runtime not re-probed.

## F107-01 — High — `requiredHiredCoverageShare` has zero callers; injury never produces a coverage obligation (still open, confirmed)

**Evidence.** Grep across `src/`: definition + tests only. Observation
duplicates a binary version (`coverage = 1 − laborFactor`, laborFactor ∈
{0,1}) that overstates ill-owner cover (50% severity → "cover 100%"),
carries no `enablingTool`, deadline, headcount, or hours. Solo-owner
guidance (`ownerRecoveryGuidance`, `blockedAlternatives`) offers
`rest_until_fit`/`end_day` but not `hire_worker` — the one tool that
replaces the lost hours. Advertised capability (lat `Owner work capacity`:
"forces hired coverage for the missing share") is dead as an obligation.

**Exact fix.**
1. `src/farmbench/engine/observe.ts` owner view: replace inline binary
   computation with `requiredHiredCoverageShare(ownerLifecycleOf(state))`
   (injury-seam share: `1 − ownerCapacityMultiplier` when no lifecycle
   illness), publish `requiredCoverageShare`,
   `requiredCoverHoursPerDay = share × SUSTAINABLE_DAILY_HOURS`,
   `coverageDeadlineDay = expectedRecoveryDay`, `enablingTool: 'hire_worker'`.
2. `src/farmbench/engine/wellbeing-system.ts#ownerRecoveryGuidance` and
   `src/farmbench/tools/tool-codes.ts#blockedAlternatives`: include
   `hire_worker` (when callable/external-labor allowed) in the solo list.
3. Optionally persist an obligation via `get_upcoming_obligations`
   (`finance/obligations-night.ts#upcomingObligationItems`): prospective
   wage exposure = cover hours × market wage ask until recovery day (read-only projection).

**Proposed regressions.**
- Positive: ill owner (severity 75%) → observation
  `requiredCoverageShare = 0.75`, enabling tool `hire_worker`, alternatives
  include it with zero crew.
- Negative: active owner → share 0, no hint, alternatives unchanged;
  retired owner → share 1 with landlord-mode wording.

## F107-02 — Medium — Lifecycle illness/retirement not folded into pooled owner capacity

**Evidence.** `capacityResourcesForState` sets
`ownerCapacityMultiplier: ownerCapacityMultiplier(injurySeam)` — injury
seam only. A lifecycle-ill (no injury seam) owner gets multiplier 1, so
`phaseCapacity.crewHours` counts a full owner share that
`operatorQualifiedForOperation` simultaneously refuses to bind to W-owner.
Scheduler productive-hours apply the same seam-only factor for W-owner
orders. Result: activation capacity can overstate schedulable hours until
hired cover is actually bound; the pooled number disagrees with binding.

**Exact fix.** `src/farmbench/engine/scheduler/capacity.ts`: add
`ownerCapacityMultiplierForState(state) =
isOwnerUnavailable(injury, lifecycle) ? 0 :
ownerCapacityMultiplier(injury) × ownerLaborFactor(lifecycle)` and use it
in `capacityResourcesForState` and in `scheduler/index.ts` productive-hours
owner factor. Keep `ownerWorkOutcome` ill-hours semantics untouched (binding gate already refuses).

**Proposed regressions.**
- Positive: ill lifecycle, no injury seam, 0 hired → owner share of
  `crewHours` = 0; with 1 hired hand → exactly the hired share.
- Negative: active owner unchanged; injury-seam convalescent ramp unchanged.

## F107-03 — Medium — Owner death is frozen at the facade but has no scoring outcome or dispatcher gate (residual)

**Evidence.** Resolved part: `facade.ts` tick returns early on
`isRunOverByOwnerDeath`; `settle_owner_lifecycle` returns `runOver: true`.
Residual: `FarmOutcome` (`scoring.ts`) lacks a deceased variant —
`scoreFarmRun` resolves a solvent deceased run as `completed`/holding;
`dispatcher.ts` terminal gate checks `bankruptcyReason` only, so after
death the agent can still invoke non-owner tools (clock frozen only when
the facade tick path is used). Terminal condition is documented
("death ends the run") but not uniformly enforced.

**Exact fix.** Add `'deceased'` to `FarmOutcome`; `scoreFarmRun` resolves
`isRunOverByOwnerDeath(...) → 'deceased'` before the bankruptcy default
(publish both bases as today, outcome basis forced per existing rule for
non-completed); `runner/dispatcher.ts#invokeToolCore`: after the bankruptcy
gate, reject non-read tool calls with code `RUN_OVER` (register in
`tool-codes.ts`) carrying `{reason:'owner_deceased', enablingTool:
'get_owner_status'}`. Keep `facade` freeze as-is.

**Proposed regressions.**
- Positive: settle death → `scoreFarmRun` outcome `deceased`, NAV bases
  still reconcile; dispatcher rejects `hire_worker` with `RUN_OVER`, state unchanged.
- Negative: alive owner → no `RUN_OVER`; bankrupt (alive) → existing `BANKRUPT` path unchanged.

## F107-04 — Low — Payroll/distress rejections lack enabling tools; emergency-micro gate doc contradicts test-pinned behavior

**Evidence.** `pay_payroll` insufficient-cash returns
`{requiredCents}` with no `enablingTool`. `emergencyMicroDistressReason`
(`credit.ts`) comment says healthy farms cannot manufacture a distress
loan, but the handler blocks when a distress reason is present and allows
healthy opening-state draws (pinned by
`tests/unit/engine/finance-night-wiring.test.ts`). Either the comment or
the gate is wrong; an agent reading the doc will misjudge eligibility.

**Exact fix.** `labor-payroll.ts`: add `enablingTool: 'request_emergency_micro'`
plus `distressReason: emergencyMicroDistressReason(state)` to the
insufficient-funds payload. `credit.ts`: rewrite the comment to the pinned
semantics ("draws are refused once distress markers appear; solvency is
recovered via `get_insolvency_status`") *or* flip the gate if product
intent is the comment — pick one owner and pin with a test either way.

**Proposed regressions.**
- Positive: cash < wages → rejection names `request_emergency_micro`;
  healthy draw still succeeds (pinned semantics) and comment matches.
- Negative: zero payable → existing `VALIDATION_ERROR` unchanged; draw above cap still capped 500,000c.
