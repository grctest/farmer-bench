# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe, `bun test`, full check chain, or live model provider was run.

## Method

- Anchors enumerated from `prompts/scenario-prompts/11-land-expansion-leasing-farmer.md`.
- For each `src/...ts#symbol`, verified file presence via filesystem and symbol
  presence/export via `(export )?(function|const|interface|type|class) <symbol>`.
- Occurrence count across `src/` via a single `rg -o -w -f` pass over the 55
  identifiers.
- `lat.md` paths and heading anchors checked against the current documentation tree.
- Findings re-derived from current code by reading the named symbols and their
  callers (not from prior reports).

## Anchor summary

- Source symbol anchors: **55 checked, 0 missing, 0 unexported, 0 with ≤1 occurrence**
- Source files cited: **24 checked, 0 missing**
- `lat.md` references: **17 checked, 0 unresolved**

Key occurrence excerpt (single-pass scan):

```
total symbols: 55
distinct found: 55
(no symbol with <= 1 occurrence in src/)
```

## Anchors verified

| Anchor | File | Present | Exported |
|---|---|---|---|
| `parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | yes |
| `parcel-transfers.ts#parcelCapitalGainCents` | yes | yes | yes |
| `parcel-transfers.ts#parcelSaleQuoteCents` | yes | yes | yes |
| `parcel-transfers.ts#flexLeaseRentWithTriggerCents` | yes | yes | yes |
| `parcel-transfers.ts#cropShareFiftyFiftyCents` | yes | yes | yes |
| `parcel-transfers.ts#grazingLeaseCents` | yes | yes | yes |
| `lease-engine.ts#createLeaseAgreement` | yes | yes | yes |
| `lease-engine.ts#settleDueCropShare` | yes | yes | yes |
| `leases.ts#leaseNoticeRequiredDay` | yes | yes | yes |
| `leases.ts#missedNoticeRecurrenceDay` | yes | yes | yes |
| `leases.ts#leaseRenews` | yes | yes | yes |
| `registry/leases.ts#leasesToolEntries` | yes | yes | yes |
| `registry/land-auctions.ts#landAuctionsToolEntries` | yes | yes | yes |
| `credit.ts#creditDecision` | yes | yes | yes |
| `credit.ts#creditRateBps` | yes | yes | yes |
| `credit.ts#emergencyMicroDistressReason` | yes | yes | yes |
| `finance.ts#issueTermLoan` | yes | yes | yes |
| `finance.ts#borrowOperatingLine` | yes | yes | yes |
| `finance.ts#serviceDueTermLoans` | yes | yes | yes |
| `lender.ts#checkLenderCovenants` | yes | yes | yes |
| `lender.ts#borrowingBaseFromState` | yes | yes | yes |
| `lender.ts#lienSaleGuard` | yes | yes | yes |
| `lender.ts#recordWarehouseReceipt` | yes | yes | yes |
| `lender.ts#hasWarehouseReceipt` | yes | yes | yes |
| `lending-night.ts#interestAccrualNight` | yes | yes | yes |
| `lending-night.ts#settlementSweepsNight` | yes | yes | yes |
| `lending-night.ts#covenantsNight` | yes | yes | yes |
| `obligations-night.ts#leaseRentNight` | yes | yes | yes |
| `obligations-night.ts#propertyTaxNight` | yes | yes | yes |
| `obligations-night.ts#machineryLeaseNight` | yes | yes | yes |
| `finance-system.ts#createFinanceSystem` | yes | yes | yes |
| `water-rights.ts#acquireWaterRight` | yes | yes | yes |
| `water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes |
| `water-rights.ts#winterisationStatus` | yes | yes | yes |
| `water-rights.ts#burstPipeOutcome` | yes | yes | yes |
| `tile-drainage.ts#installTile` | yes | yes | yes |
| `tile-drainage.ts#repairTileBlowout` | yes | yes | yes |
| `infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes |
| `infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes |
| `infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | yes | yes |
| `equipment-acquisition.ts#buyMachine` | yes | yes | yes |
| `equipment-acquisition.ts#sellMachine` | yes | yes | yes |
| `equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes |
| `contractor-capacity.ts#bookContractor` | yes | yes | yes |
| `automation-assets.ts#buyAutomationAsset` | yes | yes | yes |
| `automation-assets.ts#serviceAutomationAsset` | yes | yes | yes |
| `power-system.ts#installGenerator` | yes | yes | yes |
| `power-system.ts#advancePowerNight` | yes | yes | yes |
| `capacity.ts#capacityResourcesForState` | yes | yes | yes |
| `scoring.ts#computeDetailedNav` | yes | yes | yes |
| `scoring.ts#scoreFarmRun` | yes | yes | yes |
| `invariants.ts#assertStateInvariants` | yes | yes | yes |
| `observe.ts#buildObservation` | yes | yes | yes |
| `ledger.ts#postLedgerEntry` | yes | yes | yes |
| `land-state.ts#LandParcelState` | yes | yes | yes |

## `lat.md` references verified

`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `land-water.md`, `finance.md`,
`finance-night.md`, `machinery-labor.md`, `scheduler.md`, `enterprise-economics.md`,
`events-markets.md`, `state-model.md`, `scoring.md`, `tool-domains.md`,
`runner-scripts.md#Stress packs and scenario families`,
`validity-evidence.md#Coverage and methodology`,
`error-model.md#Validation boundaries`, `validity.md#Publication gates` — all resolve.

## Finding re-derivation checks

| Check | Command-equivalent | Result |
|---|---|---|
| `lastRenegotiatedYearIndex` reader exists | scan `src/` | Only declaration (`lease-engine.ts:80`) and assignment (`:354`); no reader → no per-year cap (LAND-02) |
| Collateral-sale covenant writer exists | scan `withCovenantMarker(` | Only `COVENANT_NEW_DEBT_MARKER` call (`finance.ts:484`) → `COVENANT_COLLATERAL_SALE_MARKER` never written (LAND-04) |
| `terminate_lease` retires parcel/field | read handler + invariants | Handler only sets `terminated` / filters scheduled; no field/parcel removal; no invariant ties a leased parcel to a live lease (LAND-03) |
| Underwriting uses total debt | read `request_credit`/`get_credit_status` | Uses `state.finance.debtCents` (operating line) only; `dscr = cash/nav` (LAND-06) |
| `sell_land` lien guard reachable | read `resolveCollateralValueCents` | Resolves machines/structures/lots only; parcels cannot be pledged (LAND-05) |
| Duplicate renegotiation registration | read registry entries | `negotiate_lease` (community order 89) and `request_rent_renegotiation` (leases order 108) both create pending renegotiations (LAND-01) |

## Not verified (blockers)

- Fixed-seed public-dispatcher run (no explicit operator authorization; runtime
  behaviour marked **not re-probed**).
- Profitability of the persona: no 365-day run executed.
- `bun test` / full check chain: not run by instruction.

---

## Implementation verification (2026-12-31)

Static/probe verification after implementing the six findings. Every command was
run with `timeout 180`, on targeted files only (no full suite, no directory
sweeps, no builds).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-land-expansion-leasing-farmer.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/notice-dodging-tenant-farmer.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/debt-spiral-underwriting.test.ts tests/unit/agent-readiness-crossfile.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/covenant-marker-cure.test.ts` | passes (covenant marker cure) |
| `bunx biome check <12 touched files>` | 0 errors (warnings only) |

### Existing targeted suites that show pre-existing, out-of-scope failures

These failures predate this implementation pass and are outside LAND-01..06
scope:

- `tests/unit/engine/p1-lien-covenants.test.ts` — `settle_elevator` returns
  `UNIT_MISMATCH` instead of `SALE_REQUIRES_LIEN_RELEASE`.
- `tests/unit/engine/land-auctions-rent-renegotiation.test.ts` — catalog
  calibration release-gate metadata failures.
- `tests/unit/engine/agent-readiness-wave-f.test.ts` — insurance indemnity
  coverage test.
- `tests/unit/tools/registry-inventory.test.ts` — canonical list diff from other
  added tools (not `negotiate_lease`, which was removed as a deliberate fix).
- `tests/unit/entity-readiness/workers-landlord.test.ts` — two LAND-06
  negotiation-standing tests fail on `open_negotiation` (unrelated to lease
  renegotiation); LAND-08 passes.

### New regression tests

`tests/unit/agent-readiness-v6-land-expansion-leasing-farmer.test.ts`:

- LAND-01: one canonical registration; `negotiate_lease` resolves via
  `resolveToolName`; both names leave one pending request.
- LAND-02: caller-proposed rent ignored (`ignoredArgs`), engine rent applied;
  second request same year refused; fair rent anchored to `baseAnnualRentCents`.
- LAND-03: `terminate_lease` retires field/parcel; invariants pass; orphaned
  leased field rejected by `assertStateInvariants`.
- LAND-04: collateral-sale marker flows to
  `covenantInputsFromState.collateralSoldWithoutConsent` and
  `covenantResults` breach.
- LAND-05: owned parcel pledge blocks `sell_land` with
  `SALE_REQUIRES_LIEN_RELEASE`; payoff + release unblocks; unpledged sale is
  unaffected.
- LAND-06: term-loan balance drives `debt_to_asset_above_0_70` and
  `CREDIT_DENIED` for government-direct; unlevered farm passes.
