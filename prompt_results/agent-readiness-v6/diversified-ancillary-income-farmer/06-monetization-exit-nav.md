# Stage 6 - Monetization, exit and NAV

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

## Scope

Reconcile every revenue path, retire an enterprise, account for structures, disposal proceeds,
decommissioning/disposal obligations and both NAV bases, and confirm land-enterprise payments
are not counted as cash plus a receivable.

## Tool surface

| Tool | Domain / phase | Registration | Availability |
| --- | --- | --- | --- |
| `retire_enterprise` | markets / `M/A/E` | `diversification.ts#diversificationToolEntries` order 137 | none |
| `get_nav_breakdown` | observe / `*` | `observability.ts#observabilityToolEntries` order 6.6 | none |
| `enroll_land_enterprise` / `terminate_land_enterprise` / `get_land_enterprise_status` / `honour_land_enterprise_duty` | operations / `M/A/E` and `*` | `land-enterprises.ts#landEnterpriseToolEntries` | none |
| `sell_structure` | machinery / `M/A/E` | `structures.ts#structuresToolEntries` order 46.6 | none (guarded) |

## Trace

### `retire_enterprise` (energy / digester)

- **Exact schema:** hand-written: `target`, `enterpriseId`, `enterprise`, `id`, `dry_run`; the
  handler resolves the first present alias. `REQUIRED_TOOL_ARGS` has no entry, so no `allOf`.
- **Registration / availability:** one entry, `markets`, `M/A/E`, no predicate.
- **Handler:** `diversification.ts` -> `retireDiversifiedEnterprise` for `energy`/`digester`
  (the `livestock`/`apiary` branches are out of this persona's scope).
- **Engine mutation:** refuses `NOT_FOUND` with no assets; sums structure resale proceeds
  (`diversifiedDisposalProceedsCents`, already condition-scaled, no second haircut); sums the
  records' decommission liabilities; clamps the discharge to the pooled `accounts_payable`
  balance; refuses `INSUFFICIENT_FUNDS` (names `borrow_operating_line`) when cash plus proceeds
  cannot cover it; posts proceeds `cash`/`other_income`; discharges each asset's liability once
  behind `decommission-discharge:` keys (`accounts_payable`/`cash`); removes the structures and
  field `energyUse` seams; clears the site/digester collections.
- **Verified good:** the prompt's F18-01 is resolved in current source - the payable is
  discharged against `accounts_payable` with a cash gate before `energySites` is cleared.
  `retire_enterprise` on a structure that backs a site is the only sale route:
  `structures.ts#structureInUse` refuses `sell_structure` with `PRECONDITION_FAILED` and names
  `retire_enterprise`. Repeat retirement returns `NOT_FOUND`
  (`tests/energy-settlement.test.ts` pins the digester case).
- **Pooled-payable edge:** if the `accounts_payable` balance is smaller than the summed record
  liabilities (for example because another process already settled part of the pool), the tool
  removes the assets and reports `unpaidDecommissionCents`. No payable survives because the pool
  is what it paid against; the reported number is the only trace of the shortfall.
- **Asset account:** the capital was posted to `equipment`, and retirement never debits or
  credits it - the phantom asset remains on the balance sheet (F18-16).
- **Digestate:** retirement does not clear digestate inventory, which then cannot be applied
  (F18-15).
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** after retirement `energySites`/`digesters` are empty,
  structures removed and `energyUse` cleared; `assertDiversifiedState` passes. It does not
  cross-check the field seam or structure ids (F18-22).
- **Observation / alert:** counts drop; `get_enterprise_status` shows zero sites and zero
  liability.
- **Ledger / NAV settlement:** holding NAV: cash + proceeds - discharge, structures -
  book, obligations - discharged payable -> net roughly zero at unchanged condition (proceeds
  equal the structure's NAV). Forced NAV: the structure was carried at a 0.5 haircut while
  proceeds are 60% of capital, so liquidation is *higher* than the forced mark - the standard
  structure-haircut behaviour, not a diversified-specific mint.
- **Evidence class:** source-verified + committed-artifact (test).

### Both NAV bases

- **Holding (`computeNav`)**: energy/digester structures enter through `structures`
  (`structureNavBasisCents` = `fullResaleValueCents` when stamped, else `resaleValueCents`),
  with one condition write-down in `environmentalQualityBreakdown.structureConditionCents`;
  the decommission payable enters through `obligations` = `outstandingObligationsCents`
  (which includes `accounts_payable`) plus compliance liability.
- **Forced (`forcedLiquidationBreakdown`)**: the same sums with `structures: 0.5`,
  obligations at par.
- **No double count:** the structure asset appears once (structures bucket); the payable once
  (obligations); the memo fields `infrastructureAssetNavCents`, `manureFacilityNavCents`,
  `complianceLiabilityNavCents`, `landEnterpriseReceivable` and `leaseRentLiability` are
  published for audit but excluded from `total` (`navAssetTotalCents`/`navLiabilityTotalCents`).
- **Land enterprise:** `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket` is a
  memo bucket; enrollment pays cash immediately (`enrollLandEnterprise` debits cash), so NAV
  does not add a receivable. Non-double-count verified.
- **Export meter:** not in NAV at all (F18-19).
- **Evidence class:** source-verified.

### `assertDiversifiedState`

- Validates collection caps (events 40, energy sites 20, digesters 20), event heads/money/day,
  energy sites reference a real field and have bounded capacity/performance/settled meter
  stamps with non-negative revenue and liability, and digester ids are unique with valid dates
  and non-negative capital/revenue/liability and a settled year not before installation.
- Does not validate energy-site id uniqueness, `installedYearIndex/Day`, `capitalCents`, event
  `offeringId`, or the `field.energyUse` <-> site pairing (F18-22).
- Evidence class: source-verified.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | Retirement is registered once and reachable | source-verified | order 137 | pass |
| 2 | Energy/digester retirement discharges the payable once with a cash gate | source-verified | `retireDiversifiedEnterprise`; F18-01 historical | pass |
| 3 | Disposal proceeds price the structure once at current condition | source-verified | `diversifiedDisposalProceedsCents` reads `resaleValueCents`; `applyStructureConditionWrite` keeps it condition-scaled | pass |
| 4 | A site-backed structure cannot be sold around the retirement path | source-verified | `structureInUse` names `retire_enterprise` | pass |
| 5 | Repeat retirement is safe | source-verified + committed-artifact | `NOT_FOUND`; test | pass |
| 6 | The structure asset is removed from NAV at retirement | source-verified | structures filtered by removed ids | pass |
| 7 | The ledger asset is removed at retirement | source-verified | no `equipment` posting in retirement | **fail** (F18-16) |
| 8 | Digestate inventory remains usable or realizable after retirement | source-verified | `applyDigestate` gate; byproduct sale gate | **fail** (F18-15) |
| 9 | Land-enterprise payment is counted once | source-verified | memo bucket excluded from `total`; cash posted at enrollment | pass (non-finding) |
10 | Both bases reconcile | source-verified | `reconcileNavBreakdown`; `NAV_ASSET_TOTAL` excludes memo buckets | pass |
| 11 | State invariant rejects malformed diversified records | source-verified | `assertDiversifiedState` partially | partial (F18-22) |
| 12 | Export-meter receivable appears in NAV | source-verified | no power bucket | **fail** (F18-19, Low) |

## Stage verdict

**Partially functional.** The NAV fold counts each diversified asset and liability once in both
bases, retirement discharges the decommission liability and removes the structure, and the
land-enterprise payment is correctly memo-only. The ledger side is not reconciled (capital in
`equipment`, never disposed), digestate can be orphaned, and the diversified invariant is
one-sided.

## Notes / non-findings

- `retire_enterprise`'s `livestock` and `apiary` branches clear assets without posting any
  sale or write-off. That is outside this persona's scope (only the dig/energy targets are in
  scope) but would be a NAV cliff if used as a general exit.
- The forced-basis structure haircut making retirement proceeds exceed the forced mark is the
  published policy (`FORCED_LIQUIDATION_HAIRCUTS`), shared by every structure.
