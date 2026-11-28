# Verification — pasture and grazing-lease farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified): `TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` (`:736`) / `exportToolSchemas` (`:802`) → `availableToolsForState` (`:714`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:325`) → `invokeTool` (`runner/dispatcher.ts:835`). `buildObservation` is at `engine/observe.ts:2377`; `postLedgerEntry` at `engine/ledger.ts:141`; `scoreFarmRun` / `computeDetailedNav` at `engine/scoring.ts:968` / `:1484`; `assertStateInvariants` at `engine/state/invariants.ts:106`.

## Symbol-location audit (current owners)
| Symbol | Current location |
|---|---|
| `grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts` |
| `createLeaseAgreement` | `src/farmbench/engine/lease-engine.ts` |
| `leasesToolEntries` | `src/farmbench/tools/registry/leases.ts:222 (lease_pasture :942-1141)` |
| `PADDOCK_REST_DAYS_REQUIRED / RESIDUAL_MIN_CM / checkRotation / grazePaddock / restPaddockGrowth / PARASITE_DECAY_PER_REST_DAY / manureHandlingEconomics` | `src/farmbench/engine/grazing.ts` |
| `AU_PER_HEAD_BY_SPECIES / stockingDensityAuHa / overstockingConditionPenalty / overstockingMortalityUplift / pastureGrowthKgHa / grazingDaysAvailable` | `src/farmbench/engine/housing-grazing.ts` |
| `pastureIntake` | `src/farmbench/engine/livestock-tick-helpers.ts:126` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts (:950-975 stocking)` |
| `reserveCoverageDays / allocateSequentialShares / conditionDrift` | `src/farmbench/engine/livestock-reserves.ts` |
| `failedInfrastructureKinds` | `src/farmbench/engine/infrastructure-assets.ts` |
| `fieldWorkToolEntries / housingToolEntries` | `src/farmbench/tools/registry/field-work.ts / housing.ts` |
| `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts:282` |
| `validatePaddockState` | `src/farmbench/engine/housing.ts` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-27 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

Exposed: `lease_pasture`, `assign_pasture`, `manage_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water` across `leasesToolEntries`, `fieldWorkToolEntries`, `housingToolEntries`. Reachable: leased/materialized field, rest/residual/fence/water gates, failed-asset refusal. Executed: rotation/rest/parasite and stocking pass run in the tick. Effective: intake from only first field (F1); density sums all acres. Observable: `get_field_status`, `manage_pasture action=status`, `check_rotation`. Settled: rent at Night; paddock cap faults (F3). Repeatable: two rotation/rest cycles structurally available; economics not re-probed.

## Probe limitations
Runtime behavior, one-seed profitability, and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Leased grass and rotation only. Cropland leases, purchased feed, breeding and marketing are out of scope except where a grazing decision changes them.
