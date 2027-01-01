# Prompt: The three-enterprise shared-capacity farmer

Source-first audit report for `prompts/scenario-prompts/105-three-enterprise-shared-capacity-farmer.md`, written on **2026-12-28**, with remediation status updated **2026-12-31**.

## Remediation verdict (2026-12-31)

**Implemented and verified**

All six findings in [findings-and-fixes.md](findings-and-fixes.md) are implemented in the current tree and covered by `tests/unit/agent-readiness-v6-three-enterprise-shared-capacity-farmer.test.ts` (12 tests, passing):

- **TESC-01** — ledger postings carry an optional structured `enterpriseId`; work-order, greenhouse, cooler and generator costs allocate into enterprise roll-ups surfaced by `get_enterprise_status`.
- **TESC-02** — `DEFAULT_CAPACITY_RESOURCES` no longer publishes a dead `crew` value; `capacityResourcesForState` is the single `crew = 1 + employed` authority.
- **TESC-03** — `phaseCrewHoursUsedForState` is the single shared phase pool consumed by `runScheduler`, `herdWorkPhaseHours` and `get_action_capacity`.
- **TESC-04** — direct dairy and apiary chores (including apiary harvest) claim crew hours from that same phase pool and take the priced overtime path when exhausted.
- **TESC-05** — `createOperationWorkOrder` validates `enterpriseId` and derives the field (or `greenhouse:<fieldId>` protected-cover) bucket so same-field enterprises interleave.
- **TESC-06** — protected climate loops and flower coolers add to the shared power load; an outage without sufficient generator capacity holds degree-hours and skips the cooler cost with a recovery notice.

The original 2026-12-28 audit evidence and pre-remediation tables are preserved verbatim under [Pre-remediation snapshot (2026-12-28 audit)](#pre-remediation-snapshot-2026-12-28-audit).

## Findings at a glance (post-remediation)

| ID | Severity | Status | Summary |
|---|---|---|---|
| TESC-01 | Medium | Implemented and verified | Shared-asset costs allocate to a structured `enterpriseId` cost-centre and roll up per enterprise |
| TESC-02 | Low | Implemented and verified | Crew has one state-derived authority (`capacityResourcesForState`); `DEFAULT_CAPACITY_RESOURCES` carries no `crew` |
| TESC-03 | High | Implemented and verified | Herd musters, work orders, care tasks, direct chores and apiary work share one phase crew pool |
| TESC-04 | Medium | Implemented and verified | Direct dairy/apiary chores claim shared phase crew hours instead of bypassing the pool |
| TESC-05 | Medium | Implemented and verified | Enterprise fairness keys are publicly addressable and protected fields derive a distinct greenhouse bucket |
| TESC-06 | Medium | Implemented and verified | Greenhouse climate and cooler energy are coupled to the shared power budget with actionable notices |

Implementation status details and test names: [findings-and-fixes.md#implementation-status](findings-and-fixes.md#implementation-status-2026-12-31).
Verification commands and evidence: [verification.md](verification.md#implementation-verification-2026-12-31).

## Report contents

- [verification.md](verification.md) — anchor verification, span check, evidence ledger and remediation commands
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios and implementation status
- [01-activation.md](01-activation.md) — stage 1: three-domain activation
- [02-shared-capacity.md](02-shared-capacity.md) — stage 2: one shared capacity pool
- [03-arbitration.md](03-arbitration.md) — stage 3: cross-enterprise arbitration and queue recovery
- [04-shared-asset.md](04-shared-asset.md) — stage 4: shared cooler/generator accounting
- [05-settlement.md](05-settlement.md) — stage 5: once-only settlement and NAV

---

## Pre-remediation snapshot (2026-12-28 audit)

## Audit header

| Field | Value |
|---|---|
| Audit date | 2026-12-28 (UTC) |
| Fixed seed | `1` (documented persona seed; no runtime run executed) |
| Ruleset | `realism_v1` |
| Opening scenario | Canonical `standard` opening (`CANONICAL_OPENING_ID = 'standard'`, `src/farmbench/engine/state/opening-scenarios.ts`) |
| Horizon | 365 crop-year days (`clock.yearIndex 0`, 1,460 ticks, 4 phases/day) |
| Persona enterprises | **Dairy** (`dairy_cow` herd), **Greenhouse** (protected structure on `F-001`), **Apiary** (bee colonies) |
| Contended resources | **Crew hours** (`capacityResourcesForState.crew` → `phaseCapacity.crewHours`), **generator/power** (`installedAutomationLoadKw` vs `generatorKw`/`generatorFuelL`), and farm-level **cooler/energy billing** |
| Evidence classes | `source-verified`, `committed-artifact`, `runtime-probed`, `historical` |
| Runtime scope | **No runtime-probed claims.** No fixed-seed dispatcher probe was authorized for this pass; no `bun test`, full check chain, or live model provider was run |

## Verdict

**Partially functional**

- **Technical support:** partial. The scheduler arbitration, state-derived capacity, shared ancillary caps and the land-enterprise NAV double-count fix all resolve in current source. However the shared-capacity model is not a single ledger: herd-muster hours are budgeted separately from scheduler work-order hours (TESC-03), routine dairy/apiary chores bypass the crew pool (TESC-04), the enterprise fairness key is not publicly drivable for enterprises that share a field (TESC-05), and the greenhouse/cooler energy bill is not coupled to the shared power budget (TESC-06). TESC-01 and TESC-02 remain open at their current symbol owners.
- **Economic result:** not established. No fixed-seed 365-day play-through was run. Static cost arithmetic also shows the three-enterprise setup is not free from opening cash: one greenhouse (6,000,000 c) plus a 6-head dairy herd (1,200,000 c) plus a new milking parlor (9,000,000 c) exceeds the 10,000,000 c opening cash unless the agent leases or borrows.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| TESC-01 | Medium | Open (confirmed) | Shared-asset costs post once at farm level with no `enterpriseId` allocation across the three contending enterprises |
| TESC-02 | Low | Open (confirmed) | `DEFAULT_CAPACITY_RESOURCES.crew = 2` is overwritten unconditionally by `capacityResourcesForState` |
| TESC-03 | High | Open (new) | Herd-muster crew hours (`herdWorkPhaseHours`) and scheduler crew hours (`runScheduler`) are budgeted independently; neither subtracts the other's phase consumption |
| TESC-04 | Medium | Open (new) | Routine dairy and apiary chores use per-enterprise phase caps (`HERD_CHORE_PHASE_CAP`, `APIARY_CHORE_PHASE_CAP`) and cash overtime instead of the shared crew pool |
| TESC-05 | Medium | Open (new) | Enterprise arbitration key `enterpriseId ?? fieldId` cannot be set by any public work-order tool, so same-field enterprises collapse into one bucket |
| TESC-06 | Medium | Open (new) | Greenhouse climate energy and cooler operating costs are cash-only and ignore the shared generator/power budget |

Details, exact file/symbol fixes, and positive/negative regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence summary

| Check | Result |
|---|---|
| Prompt source anchors | 5/5 resolve (`capacityResourcesForState`, `dailyLaborCycle`, `computeNav`, `GENERATOR_REGISTRATION_KW`, `DIGESTATE_HANDLING_COST_CENTS_PER_KG`) |
| Current-implementation-notes symbols | 5/5 resolve and are exported |
| Cited source files | all present (see [verification.md](verification.md)) |
| `lat.md` references | 8/8 present |
| Resolved guard checks | 5/5 confirmed at current symbols (arbitration/pause/resume, state-derived capacity, shared ancillary caps, land-enterprise NAV double-count removal, sole cooling gate) |
| Runtime probes | 0 (not authorized / not performed) |
| `bun test` / full check chain / live provider | Not run (excluded by the prompt) |

## Report contents

- [verification.md](verification.md) — anchor verification, span check and evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes and regression scenarios
- [01-activation.md](01-activation.md) — stage 1: three-domain activation
- [02-shared-capacity.md](02-shared-capacity.md) — stage 2: one shared capacity pool
- [03-arbitration.md](03-arbitration.md) — stage 3: cross-enterprise arbitration and queue recovery
- [04-shared-asset.md](04-shared-asset.md) — stage 4: shared cooler/generator accounting
- [05-settlement.md](05-settlement.md) — stage 5: once-only settlement and NAV

## Method

- Evidence classes: every claim in this pass is `source-verified` unless marked otherwise. No `runtime-probed` claims are made because no dispatcher probe was authorized.
- Source-first: current source was read before any prior report; prior reports were not used to establish status.
- Scope: agentic farming operations only. Home life, succession, unrelated tech trees, and hired-labour management simulations were excluded. Hired labour and contractors were treated only as capacity inputs.
- Every claim that reaches a code path names the public tool, dispatcher gate, handler, engine mutation, scheduler/Night caller, persisted state, observation, ledger/NAV settlement and exact source symbol.

