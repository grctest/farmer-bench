# Flex and crop-share lease farmer — agent readiness audit (v6)

**Persona:** lease-terms tactician. Edge is the contract: fixed/flex/50-50 terms, notices, share settlement, pasture by acre or AUM.
**Assigned prompt:** `prompts/scenario-prompts/80-flex-crop-share-farmer.md`

**Verdict: Partially functional.**
- Technical support: lease creation, two annual rent installments, notices/renewal/termination, crop-share and flex settlement, and pasture leases are registered and settled at Night. A lease created after an installment day never pays that year's rent, renegotiation has no per-lease/per-year guard, and the payable wall misstates share obligations.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `leasesToolEntries`, `landAuctionsToolEntries` → `lease-engine.ts`/`leases.ts`/`lease-shared.ts`/`parcel-transfers.ts` → Night `leaseRentNight` / `settlementSweepsNight` → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Terms and acquisition | fully functional | [stage-2-terms-acquisition.md](stage-2-terms-acquisition.md) |
| 3 | Rent and renegotiation | partially functional | [stage-3-rent-renegotiation.md](stage-3-rent-renegotiation.md) |
| 4 | Notices and renewal | fully functional | [stage-4-notices-renewal.md](stage-4-notices-renewal.md) |
| 5 | Crop-share and flex settlement | partially functional | [stage-5-share-flex-settlement.md](stage-5-share-flex-settlement.md) |
| 6 | Pasture terms | partially functional | [stage-6-pasture-terms.md](stage-6-pasture-terms.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| FL-1 | High | A lease created after an installment day (e.g. day 216) never pays that year's rent, and no readout flags the missed installment | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` |
| FL-2 | Medium | Rent renegotiations have no per-lease or per-year guard, so stacked accepted offers farm landlord standing and re-price rent | `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` |
| FL-5 | Medium | The payable wall misstates share obligations: crop-share items carry gross revenue instead of the landlord half, and flex items carry the base annual rent even when the settlement is higher | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/tools/registry/leases.ts` (lines 1727, 1860) |
| FL-4 | Low | The legacy 3-segment notice key is still written alongside the year-stamped key | `src/farmbench/engine/lease-engine.ts` notice writers |
| FL-3 | Low | Lease id reuse remains possible when ids are caller-supplied | `src/farmbench/engine/lease-engine.ts#leaseIdentityConflict` |
| FL-6 | Low | `lease_pasture` returns an empty `ignoredArgs` while clamping caller rates and overriding caller acres with the bound field's acres | `src/farmbench/tools/registry/leases.ts` (`lease_pasture`), `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` |

Prior F1 is not reproduced (the year-stamped notice key wins). See [verification.md](verification.md).
