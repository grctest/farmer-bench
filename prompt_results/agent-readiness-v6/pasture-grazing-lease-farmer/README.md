# pasture and grazing-lease farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — per-acre/AUM leases materialize grazable fields, rotation gates and rest/parasite recovery are live, and stocking pressure reaches the tick; field-pasture intake uses only the first field while density sums all acres, and the lease result mislabels consumed rate inputs as ignored**. Economic viability is **Not verifiable without a fixed-seed season**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent leasing the acres or AUMs the herd needs, rotating paddocks on rest and residual rules, watching stocking density, and resting pasture back to growth. It buys no pasture and formulates no TMR.

## Scope
Leased grass and rotation only. Cropland leases, purchased feed, breeding and marketing are out of scope except where a grazing decision changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Leasing | stage-2-leasing.md | Partially functional |
| 3 Rotation and enabling | stage-3-rotation-and-enabling.md | Fully functional |
| 4 Growth and recovery | stage-4-growth-and-recovery.md | Fully functional |
| 5 Stocking | stage-5-stocking.md | Partially functional |
| 6 Reserves and condition | stage-6-reserves-and-condition.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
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

## Re-run summary
Findings carried forward (all re-verified source-verified): 3. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
