# Stage 7 — NAV, decommission and resale (`solar`)

**Verdict: Partially functional** (source-verified). Decommission books once, reads once in NAV and discharges once at retirement; converted fields shed crop NAV without double-counting the structure. NAV prices condition-adjusted resale rather than `energyCapacityFactor`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `DIVERSIFIED_RESALE_SHARE = 0.6` | `diversified-enterprises.ts#convertFieldToEnergy` structure `resaleValueCents` | source-verified | Settled |
| `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` booked once | `#decommissionBookingOnceKey` in `#convertFieldToEnergy` | source-verified | Settled |
| Liability read once by NAV | `scoring.ts#outstandingObligationsCents` reads pooled `accounts_payable` | source-verified | Settled |
| Discharge once at retirement, clears seam | `diversified-enterprises.ts#retireDiversifiedEnterprise` lines 1407–1547 | source-verified | Settled / durable |
| No crop NAV double count | `agronomy.ts#createAgronomySystem` skips `energyUse` fields; structure is the NAV asset | source-verified | Effective |
| Resale priced once, no second capacity-factor haircut | `diversified-enterprises.ts#diversifiedDisposalProceedsCents`; `scoring.ts#structureNavBasisCents` | source-verified | Effective |
| `energyCapacityFactor` not a NAV bucket | `scoring.ts` uses it only for registered infrastructure assets (line 1202), not energy sites | source-verified | Gap (SO-NAV-CAPACITY) |

## Complete trace

- **Public tool/action and schema.** `retire_enterprise` (order 137, domain `markets`, phase `M/A/E`) with a hand-written closed schema (`target`, `enterpriseId`, `enterprise`, `id`, `dry_run`); `accepts target='energy'`. `get_nav_breakdown` and `get_enterprise_status` expose the valuation inputs and `decommissionLiabilityCents`.
- **Registration / availability predicate.** `retire_enterprise` registered once; no availability predicate. Enabling hints `retire_enterprise` from `structures.ts` resolve to this name.
- **Handler.** `retire_enterprise` calls `retireDiversifiedEnterprise(state, state.clock, target)`; a failed retirement returns the original state with a specific code.
- **Engine mutation.** Conversion posts capital and decommission (stage 2). NAV: `computeNav`/`computeDetailedNav` price every structure via `structureNavBasisCents` (`fullResaleValueCents` or `resaleValueCents`, then one condition write-down); decommission liability is already in `accounts_payable` and is read once by `outstandingObligationsCents` into `obligations`. Retirement computes disposal proceeds from `diversifiedDisposalProceedsCents` (condition-adjusted resale, no second haircut), pays each asset's own liability behind `decommission-discharge:<asset-key>` once key, refuses `INSUFFICIENT_FUNDS` when payable exceeds cash + proceeds, removes the site, structure and `field.energyUse`, and leaves no unattributed payable.
- **Scheduler/Night caller.** `structuresWearNight` and `applyStructureWeatherDamage` (storm events) lower structure condition and resale through the canonical write; `computeNav` then prices that single write-down. No Night settlement of decommission occurs — discharge is the retirement tool only.
- **Persisted state and invariants.** Sites, structures, ledger once keys and `accounts_payable` persist; `assertStateInvariants`/`assertDiversifiedState` bound the records; `assertNavBreakdownReconciles` keeps asset/liability sums equal to NAV.
- **Observation/alert.** `get_enterprise_status.energySiteStatus` discloses `condition`, `conditionFactor`, `decommissionLiabilityCents` and the pooled `decommissionLiabilityCents`; `get_nav_breakdown` shows the structures and obligations buckets.
- **Ledger/NAV settlement.** Capital debits `equipment`, credits `cash`; decommission debits `losses`, credits `accounts_payable`; disposal credits `other_income`, debits `cash`; discharge debits `accounts_payable`, credits `cash`. Each is balanced and once-keyed where replay matters.
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents`, `#decommissionDischargeOnceKey`, `#retireDiversifiedEnterprise`, `#DIVERSIFIED_RESALE_SHARE`, `#DIVERSIFIED_DECOMMISSION_SHARE`; `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`, `#structureNavBasisCents`, `#structureWriteDownCents`, `#outstandingObligationsCents`, `#navAssetTotalCents`, `#reconcileNavBreakdown`; `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`; `src/farmbench/engine/power-system.ts#applyPowerAvailabilityBucket`; `src/farmbench/tools/registry/diversification.ts` order 137.

## Power-availability bucket (scope guardrail)

`applyPowerAvailabilityBucket` writes `extendedSystems.power.availabilityFactor` only when `runConfig.enablePowerAvailabilityBucket` is set; `scoring.ts#environmentalQualityBreakdown` reads that single field into `powerContinuityCents` and `NAV_BUCKET_PRODUCERS` records it as the opt-in producer. No second NAV credit for power continuity was found, and `assertPowerAvailabilityParity` bounds it when enabled.

## Findings

- **SO-NAV-CAPACITY (Low)** — see `findings-and-fixes.md`: the metered `energyCapacityFactor` is not a NAV bucket; NAV uses the already condition-adjusted resale basis. Storm damage still reaches NAV through condition→resale exactly once, so this is a valuation-authority caveat rather than a dead loop.

[Back to index](README.md).
