# Profit and repeatability

## Scope

Complete lease payment plus at least two rotation/rest cycles within 365 days; verify rent, feed, condition, mortality and terminal NAV; separate technical support from economic viability.

**Stage status: Not verifiable / not functional.** A 365-day fixed-seed run was not authorized or executed. Source verification establishes that the public rotational path is blocked and that a rent/termination exploit exists; it cannot establish persona profitability.

## Evidence matrix

Evidence classes: `SV` = source-verified; `CA` = committed-artifact lead; no `RP` claim is made. Baseline for all evidence: seed `scenario-farm-year` (canonical `farm-year-1y`; no persona seed exists), ruleset `realism_v1`, opening `buildStartingState` (`home_place_40`, 40 leased acres, 60 layers, no paddocks), horizon 365 days.

| Gate | Tool / action and exact provider schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol / class |
|---|---|---|---|---|---|---|---|---|
| Lease payment | `lease_pasture` creates the agreement; `get_lease_status` exposes upcoming rent; `settle_crop_share` is not used for grazing | `leasesToolEntries` phase `M/A/E`; `get_lease_status` phase `*` | Two installments on days 1 and 215 via `splitLeaseRent`; pure grazing leases payable through `payableLeaseInstallmentCents` | `leaseRentNight` in `finance-system.ts`; `upcomingObligationItems` read model | `LeaseAgreement.installments`; shortfall marker; landlord standing; `assertLeaseRentObligations` | `get_lease_status.upcomingRent`; obligations wall | Debit `rent`, credit `cash`; uncovered `accounts_payable`; remaining rent enters NAV obligations | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#payableLeaseInstallmentCents`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` — SV |
| At least two rotation/rest cycles | `establish_paddock` → `rotate_pasture` ×2 → `graze_paddock`; `check_rotation` | Housing tools `M/A/E`; paddocks must exist | `rotate_pasture` grazes destination one day, resets `restDays=0`, rests vacated; `advancePaddocksNight` increments rest | Night rest clock; no scheduler | `PaddockState.restDays/forage/parasite/ceiling`; `HerdState.paddockId/lastGraze*`; `assertHousingInvariants` | `get_observation.graze`; `check_rotation` verdicts | No rent/feed postings on rotation itself | `src/farmbench/engine/grazing.ts#advancePaddocksNight`, `#restPaddockGrowth`; `src/farmbench/tools/registry/housing.ts#invokeRotatePasture` — SV |
| Feed cost | Stored feed is consumed from inventory; pasture is non-ledger | Tick-driven; no direct pasture purchase | `finalizeHerdTick` posts consumed stored feed (`feed`/`inventory`), pastures are free after lease rent | Night feed settlement in `advanceHerdForTick`/`finalizeHerdTick` | `inventory`, `feedReserveKg/Value` | `get_herd_status.reserves`; provision notices | `feed` expense, `inventory` credit; no double count of pasture feed in `feedSufficiency` | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` — SV |
| Condition and mortality | No direct agent input; state-derived | Same tick | `conditionDrift`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `settleMortality` | Night livestock tick | `HerdState.conditionScore`, `head`, mortality/value write-offs | `get_herd_status` condition/alerts; `get_observation.stocking` | Mortality write-offs and terminal livestock NAV through `scoreFarmRun`/`livestockNavValueCents` | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/scoring.ts#scoreFarmRun` — SV |
| Terminal settlement / NAV | No direct grazing NAV tool; `get_nav_breakdown` read-only | `scoreFarmRun`, `computeDetailedNav` | Terminal NAV includes cash, inventory, land, structures, livestock, obligations; lease rent remaining is in obligations; `leaseRentLiability` memo does not double count | Season terminal settlement; forced liquidation basis | `FarmScoreBreakdown`; `assertNavBreakdownReconciles`; no new grazing asset bucket | `get_nav_breakdown`; `scoreFarmRun` result | Once-only terminal posting is not part of holding basis; forced basis posts via `terminalSettlementPayout` | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`; `src/farmbench/season/attempt.ts#terminalSettlementPosting` — SV |
| Repeatable season path | New lease on day 1 of next year; same tools; `leaseRentNight` and renewals | Same | Auto-renew/notice day 185; rent days 1/215; paddock rest persists by year index clock | Night finance + livestock | Cross-year lease state, paddock state, herd state | `get_lease_status` / `get_observation` | Year-1 ending obligations and next-year rent are priced from persisted lease state | `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` — SV |

## Source-derived horizon arithmetic (not a runtime result)

- With `LEASE_INSTALLMENT_DAYS = [1, 215]` and a 365-day horizon, a newly signed grazing lease records two payments at half the annual rent. The first can post on Night of day 1; the second is due on day 215 if the lease remains active.
- With two paddocks that begin at `restDays = 21` (the establish handler's starting state), the engine has enough days in a year for many 21-day rest cycles. But the public schema cannot create those paddocks (F4), so the two-cycle requirement is not reachable through the public tool surface.
- Rent is fully state-derived from the signed lease and the published band; there is no caller-controlled rent passed to the settlement path. The economic floor is therefore a product/calibration question, not a caller exploit. The observed profitability cannot be established without a fixed-seed run.

## Complete trace

1. A grass renter would call `lease_pasture` on day 1, establish at least two paddocks (blocked by F4), establish a herd housing/paddock association, and rotate between rested paddocks over the season.
2. `leaseRentNight` posts both rent installments (cash or accounts payable); `get_lease_status`/`upcomingObligationItems` expose the obligation; remaining rent sits in `obligations` and NAV.
3. Each rotation drains the destination and rests the vacated paddock; Night adds regrowth, rest days, parasite decay and ceiling recovery; `advanceHerdForTick` converts pasture into feed sufficiency, condition and (if overstocked) a condition/mortality penalty. No double count of pasture intake is present in `herdSufficiency`.
4. The business case depends on the leased acres yielding enough forage to support the herd while rent, stored feed, mortality and terminal NAV remain positive. Because the public paddock path is blocked and no dispatcher probe ran, neither technical completion nor profitability is established.
5. If a run could reach termination, `scoreFarmRun` would compare opening and terminal NAV on the holding or forced basis (bankruptcy forces forced). No special grazing subsidy/asset bucket exists; leased land is not an owned NAV asset, and remaining rent is an obligation.

## Findings touched

- **F4 (Critical):** the required paddock graph cannot be created through the public provider schema.
- **F5 (High):** termination can stop rent while retaining pasture, making any profitability read suspect.
- **F1/F9/F14 (Medium/High):** acreage and feed accounting can diverge from physical grazing, changing economic results.
- **F3/F12 (Medium):** cap and accelerated rest affect repeatability over multiple cycles.

Runtime behaviour and profitability were not probed; all statements are source-verified.

## Post-remediation status (2026-12-31)

**Technically functional; profitability remains runtime-unprobed.** The blocking paddock-creation path is fixed (F4), termination no longer leaves free grazed pasture (F5), rotation no longer gifts rest (F12), and the cap has a recovery path (F3). A fixed-seed 365-day dispatcher run is still required to characterize economic viability; the remediation verified the public loop through targeted regression tests rather than a full season run.

