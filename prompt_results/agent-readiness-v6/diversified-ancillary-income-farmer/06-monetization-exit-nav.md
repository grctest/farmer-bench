# 6. Monetization, exit, and NAV

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probe executed (`probes/probe-18-nav-repeatability.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

reconcile every revenue path, `retire_enterprise`, structures, decommissioning/disposal proceeds, obligations, and both NAV bases. Check land-enterprise payments are not double-counted as cash plus receivables.

## Evidence matrix

| Gate | Tool / action | Schema & registration | Availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Revenue — agritourism | `offer_agritourism` | one registration | M/A/E, season, caps | `hostAgritourism` | none | `other_income` credit, cash debit | `revenueCents` | once-keyed; phase/season capped | `hostAgritourism` | source-verified; runtime-probed |
| Revenue — energy | `settle_energy_contracts` + `sell_power_export` | canonical + alias | due day 365; uncontested | `settleEnergyContracts`; `settlePowerExport` | Night auto-settle day 365 | `other_income`, cash, export meter | quote/revenue data | once-keyed per site-year | `settleEnergyContracts`; `settlePowerExport` | source-verified; runtime-probed |
| Revenue — biogas | `settle_biogas_revenue` | one registration | any day; once per year | `settleBiogasRevenue` | none | flat cash + digestate lot | `flatRevenue` | once-keyed | `settleBiogasRevenue` | source-verified; runtime-probed |
| Revenue — ancillary | `record_ancillary_income` | one registration | offer/work evidence | `record_ancillary_income` | none | `custom_work` credit, costs, liability | full data block | once-keyed | `finance.ts` | source-verified; runtime-probed |
| Exit — retire | `retire_enterprise` (order 137) | hand-written schema admitting `target`/`enterpriseId`/`enterprise`/`id` | phase M/A/E | `target=energy/digester` → `retireDiversifiedEnterprise`; `livestock`/`apiary` also supported; anything else → `VALIDATION_ERROR` with `validTargets` | none | clears the enterprise records, structures and `field.energyUse`; `notices` | `realizedProceedsCents`, `releasedDecommissionLiabilityCents`, `decommissionCashPaidCents`, `unpaidDecommissionCents` | pays 60% resale proceeds; discharges the asset's own `accounts_payable` cash-first (once key `decommission-discharge:<site>`) | `retireDiversifiedEnterprise`; `DIVERSIFIED_RESALE_SHARE`; `DIVERSIFIED_DECOMMISSION_SHARE` | source-verified; runtime-probed (F18-01 resolved) |
| NAV — structures | energy/digester structure | — | created at conversion/build; `resaleValueCents = 60%` capital; included in both NAV bases | `convertFieldToEnergy`; `buildDigester` | none | `state.structures` | `structures` component | `equipment` debit / `cash` credit | `DIVERSIFIED_RESALE_SHARE`; `get_nav_breakdown` | source-verified; runtime-probed |
| NAV — obligations | decommission payable | — | booked at construction (`losses`/`accounts_payable`); included in `obligations` and in `outstandingObligationsCents` | `convertFieldToEnergy`; `buildDigester` | none | `accounts_payable` | `obligations` component | once-keyed `decommission-booking:` | `diversifiedDecommissionLiabilityCents`; `get_nav_breakdown` | source-verified; runtime-probed |
| NAV — bases | `get_nav_breakdown` (order 6.6, `observe`, `*`) | — | always | `computeDetailedNav` / `forcedLiquidationBreakdown` | none | returns `basis`, `holding`, `forced`, `components`, `memoOnly`, `reconciliation` | both totals | — | `get_nav_breakdown`; `computeNav` | source-verified; runtime-probed |
| NAV — land enterprise | annual land-enterprise payment | — | `landEnterpriseNavBucket` memo only; not in `navAssetTotalCents` | `landEnterprises` engine | none | `landEnterpriseReceivable` outside the total | reported as memo | cash realized annually; no double count | `landEnterpriseNavBucket`; `computeNav` | source-verified |
| Obligations listing | `get_upcoming_obligations` | — | always | reads `upcomingObligationItems` | none | — | **no `accounts_payable` row** (F18-08) | — | `upcomingObligationItems` | source-verified; runtime-probed |

## Complete trace

1. Every revenue path settles through the ledger: agritourism (`other_income`), energy contract (`other_income`) + export meter (`cash`), biogas (`other_income`) and ancillary custom work (`custom_work`). Each has its own once key; none credits the same lot twice.
2. `retire_enterprise target=energy|digester` → `retireDiversifiedEnterprise`:
   - `realizedProceedsCents = structure.resaleValueCents` (60% of capital).
   - Discharges the retired asset's own `decommissionLiabilityCents` against `accounts_payable` (cash-gated) with a per-site `decommission-discharge:` once key.
   - Removes the structure, the site/digester record, and clears `field.energyUse` for an energy site.
   - Repeat retire → `NOT_FOUND`.
3. `get_nav_breakdown` returns both the holding and forced-liquidation bases; `structures` includes converted energy/digester structures; `obligations` includes the `accounts_payable` decommission.
4. `get_upcoming_obligations` builds `upcomingObligationItems`, which does not include `accounts_payable`, so decommission has no deadline row (F18-08).
5. Land enterprises: the annual payment is cash; the receivable bucket is memo-only and excluded from `navAssetTotalCents`.

## Probe evidence (seed `1`, `probes/probe-18-nav-repeatability.ts`)

- `NAV_BASES` (day 1, staged 10-acre solar at 9,000,000 c): `holding` 22,102,280 → 17,609,480 c; `forced` 17,357,733 → 10,169,253 c; `structures` 9,659,882 → 15,059,882 c (+5,400,000); `obligations` 108,000 → 1,008,000 c (+900,000); `components` includes both.
- `RETIRE_ENERGY` (field-to-energy probe): 5,400,000 c proceeds; 900,000 c decommission discharged to cash; 0 unpaid; structure removed; `field.energyUse` cleared; repeat `NOT_FOUND`.
- `RETIRE_DIGESTER_STRANDED` (biogas probe): 1,200,000 c proceeds; 200,000 c decommission discharged; leftover digestate remains in NAV (F18-06).
- `LIEN_SETTLE_BLOCK`: settlement refused when the site is pledged (`SALE_REQUIRES_LIEN_RELEASE`).
- `get_upcoming_obligations` returned 1 item with no `accounts_payable` row.

## Stage result

- **Exposed:** yes — all revenue, retirement and NAV read paths are registered and provider-visible.
- **Reachable:** yes — probes reached every settlement and both retirement targets.
- **Executed:** yes.
- **Effective:** **partial** — decommission is booked and discharged (F18-01 resolved); retirement leaves digestate stranded in NAV (F18-06); decommission is not itemized before investment (F18-08).
- **Observable/recoverable:** yes — `get_nav_breakdown`, `get_enterprise_status`, `get_upcoming_obligations` (except the missing payable row).
- **Settled/durable:** yes — balanced postings, per-asset discharge once keys, and holding/forced NAV reconciliation.
- **Repeatable/economical:** not applicable beyond the per-path caps.
- **Outcome:** structurally complete, **partial** due to F18-06 and F18-08.

