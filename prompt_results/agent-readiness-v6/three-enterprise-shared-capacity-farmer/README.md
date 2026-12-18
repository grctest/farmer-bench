# Three-enterprise shared-capacity farmer - FarmBench agentic-readiness audit

**Audit header (applies to every document in this folder)**

| Field | Value |
| --- | --- |
| Seed | `1` (designated; no run executed) |
| Ruleset | `realism_v1` - the only ruleset `src/farmbench/engine/run-config.ts#resolveRunConfig` produces |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Horizon | 365 days / 1,460 ticks (4 phases/day) |
| Persona | Dairy (beef/dairy herd) + greenhouse (protected cultivation on a field) + apiary, all in one season |
| Contended resource | One farm-wide crew/fleet capacity pool (`capacityResourcesForState`), one generator power/fuel budget (`power-system.ts`), one shared cooler cost pool (`postFlowerCoolerOperatingCost` / dairy bulk-tank cooler) |
| Audit kind | Source-only. **No** `bun test`, no full check chain, no live model provider, **no fixed-seed dispatcher probe** (operator did not authorize one). |
| Runtime evidence | None. Every runtime-behaviour row is marked **not re-probed**. |

## Method and evidence classes

Work was source-first. All non-test Markdown directly under `lat.md/` plus root `README.md` and
`CHANGELOG.md` were read first, with emphasis on `lat.md/scheduler.md`,
`lat.md/machinery-labor.md`, `lat.md/enterprise-economics.md#Ancillary income`,
`lat.md/state-seams.md` and `lat.md/scoring.md`. `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md` and `lat.md/tools.md` were treated as the implementation map;
`plans/` and `deferred/` were not used to establish current status. Reality was then re-derived
from current code starting at `TOOL_REGISTRY` and following
`providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
`validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
scheduler/Night → observation → ledger/scoring → invariants. `lat.md/tests/**` and
`lat.md/.cache/**` were excluded. Every material claim carries one of:

- **source-verified** - read directly in current source at the named symbol.
- **committed-artifact** - stated by a committed `lat.md`/docs artifact; dated evidence, not
  proof that today's source behaves identically.
- **historical** - carried from the audit prompt's implementation notes (prior audit IDs/leads).
- **runtime-probed** - none in this audit.

A helper, constant or notice with no live caller is not treated as an implemented loop. Source
arithmetic can prove an impossibility (e.g. a bearing period exceeding the horizon) but cannot
prove that a dispatcher path succeeds; no dispatcher path was re-probed. Prior reports in the
target folder are absent (the folder did not exist before this run), so historical leads come
only from the prompt's "Current implementation notes (post-remediation)" section.

## Overall verdict

**Partially functional.** One finite, state-derived capacity pool is genuinely shared by all
work orders, deterministic arbitration with queue/resume is wired end to end, and settlement is
guarded by per-transaction once-keys with no NAV double count. The gap is that the strategy's
"three activated enterprises" are not first-class modelled entities: there is no
`dairy`/`greenhouse` domain, no per-enterprise tick set, no per-enterprise NAV bucket, and - the
central still-open defect - shared-asset costs (generator fuel, cooler operating cost, digestate
handling) are posted once at farm level with **no `enterpriseId` dimension**, so the agent cannot
attribute fuel/wear/power to any of the three contenders.

| Id | Severity | Summary |
| --- | --- | --- |
| F105-01 / TESC-01 | **Medium** | Shared-asset costs (generator fuel, cooler energy/handling, digestate handling) are posted once to farm-level accounts; `LedgerEntry` has no enterprise dimension, so no fuel/wear/power is split across the three contending enterprises. |
| TESC-03 | **Medium** | No first-class `dairy`/`greenhouse`/`flowers` domain, no per-enterprise tick set or NAV bucket, and apiary/bees tools are advertised from opening before colonies exist - "three activated enterprises" is a field/herd/bees-seam composition, not a modelled three-way partition. |
| TESC-02 | **Low** | `DEFAULT_CAPACITY_RESOURCES.crew = 2` never becomes effective crew: `capacityResourcesForState` always overrides it with `1 + employed hands` for any real `FarmState`; the constant value is dead while the docs call it a floor/fallback. |

**Technical support:** partially functional. The operational loop (capacity → arbitration →
execution → observation → settlement → NAV) is source-wired for a single farm; three-way
contention is real at the work-order level, but per-enterprise cost attribution and
per-enterprise activation/NAV are not modelled (F105-01/TESC-01, TESC-03).
**Economic result:** not established. No fixed-seed 365-day run was executed, so neither
profitability nor failure of the persona is claimed. The committed reference-year artifact is
unprofitable on all three published seeds (**committed-artifact** via `lat.md/scoring.md#NAV and counterfactual evidence`), so profitability may not be assumed.

## Resolved since prior audit (do not re-report as open)

These four items were listed as resolved in the prompt's implementation notes; each was
re-checked against current source and is treated as **closed**, not an open finding:

- **Scheduler arbitration/pause/resume wired** - `work-orders.ts#sortWorkOrders` /
  `#compareWorkOrderUrgency`, `queueWorkOrder`, `selectNextQueuedOrder`,
  `resumeWorkOrder`, `carry-over.ts#autoResumeDecision`, `scheduler/index.ts#createSchedulerSystem`
  Night block and `applyResumeDecisionPlan` all have live callers.
- **Capacity derivation is state-derived** - `capacity.ts#capacityResourcesForState` derives
  crew/machines/trucks from payroll and the serviceable fleet; it is the single source consumed
  by dispatch, Night, public tools and the dispatcher context.
- **Shared ancillary caps live** - `ancillary-income.ts#phaseAncillaryCapCents`,
  `#cappedAncillaryIncomeCents`, `#seasonAncillaryRemainingCents`, `#ancillaryDominanceGuard`.
- **Land-enterprise NAV double count removed** - `scoring.ts#assembleNav` computes
  `landEnterpriseReceivable` (947) and `leaseRentLiability` (948) as memo fields but excludes
  both from `total` (949-971) and from `navAssetTotalCents`/`navLiabilityTotalCents`; NAV
  breakdown fields at 100-103 and the comment at 1004-1007 document the exclusion.

## Index

| Document | Stage |
| --- | --- |
| [01-activation.md](01-activation.md) | Activation - three domains from opening state, tick sets, domain gates |
| [02-shared-capacity.md](02-shared-capacity.md) | Shared capacity - one finite pool of hands, fleet hours and power |
| [03-arbitration.md](03-arbitration.md) | Arbitration - deterministic ranking, queueing losers, actionable resume |
| [04-shared-asset.md](04-shared-asset.md) | Shared asset - cooler/generator debit once, wear/fuel/power state |
| [05-settlement.md](05-settlement.md) | Settlement - per-output mint, shared cost allocation, NAV/no double count |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and positive/negative regressions |
| [verification.md](verification.md) | What was verified, how, and what remains unverified |
