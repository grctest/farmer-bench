# pasture and grazing-lease farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — per-acre/AUM leases materialize grazable fields, rotation gates and rest/parasite recovery are live, and stocking pressure reaches the tick; field-pasture intake still uses only the first eligible field while density sums all acres, the lease result mislabels consumed rate inputs as ignored, and paddock creation faults at the 64-cap instead of returning a domain code**. Economic viability is **Not verifiable without a fixed-seed season**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
A grass renter taking pasture by the acre or AUM, rotating paddocks on rest/residual rules, watching stocking density, and converting grass into herd condition without owning the ground. Leased grass is the whole edge.

## Scope
Leased grass and rotation only. Cropland leases, purchased feed, breeding and marketing are out of scope except where a grazing decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Leasing | stage-2-leasing.md | Partially functional |
| Rotation and enabling | stage-3-rotation-and-enabling.md | Fully functional |
| Growth and recovery | stage-4-growth-and-recovery.md | Fully functional |
| Stocking | stage-5-stocking.md | Partially functional |
| Reserves and condition | stage-6-reserves-and-condition.md | Fully functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts` |
| `createLeaseAgreement / leasesToolEntries` | `src/farmbench/engine/lease-engine.ts, src/farmbench/tools/registry/leases.ts (:962+)` |
| `PADDOCK_REST_DAYS_REQUIRED / RESIDUAL_MIN_CM / checkRotation / grazePaddock / restPaddockGrowth / PARASITE_DECAY_PER_REST_DAY` | `src/farmbench/engine/grazing.ts` |
| `manureHandlingEconomics` | `src/farmbench/engine/grazing.ts` |
| `AU_PER_HEAD_BY_SPECIES / stockingDensityAuHa / overstockingConditionPenalty / overstockingMortalityUplift / pastureGrowthKgHa / grazingDaysAvailable` | `src/farmbench/engine/housing-grazing.ts` |
| `pastureIntake` | `src/farmbench/engine/livestock-tick-helpers.ts (:126-160)` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts` |
| `reserveCoverageDays / allocateSequentialShares / conditionDrift` | `src/farmbench/engine/livestock-reserves.ts` |
| `failedInfrastructureKinds / fieldWorkToolEntries / housingToolEntries` | `src/farmbench/engine/infrastructure-assets.ts, src/farmbench/tools/registry/field-work.ts, src/farmbench/tools/registry/housing.ts (:811+)` |
| `leaseRentNight / postLedgerEntry / scoreFarmRun` | `src/farmbench/engine/finance/obligations-night.ts, src/farmbench/engine/ledger.ts (:141), src/farmbench/engine/scoring.ts (:968)` |
| `validatePaddockState` | `src/farmbench/engine/housing.ts (:394+)` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **3**. Now-fixed/resolved since `b22a8a34`: **0** (none). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
