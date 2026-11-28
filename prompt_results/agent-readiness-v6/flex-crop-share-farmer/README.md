# flex and crop-share lease farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — lease creation, state-derived rent/share math, notice tracking, Night renewal and settlement are live; notice keys leak across years, scheduled ids can be reused after settlement, and a shortfall still posts full rent without a receivable**. Economic viability is **Not verifiable by source alone**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent picking lease terms per parcel, hitting every notice deadline, renegotiating rent where triggers allow, and settling shares without dispute. It buys no land and runs no owned-acre strategy.

## Scope
Lease terms and settlement only. Land purchase/sale, production depth on the acres and marketing are out of scope except where a lease term changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Terms and acquisition | stage-2-terms-and-acquisition.md | Fully functional |
| 3 Rent and renegotiation | stage-3-rent-and-renegotiation.md | Partially functional |
| 4 Notices and renewal | stage-4-notices-and-renewal.md | Partially functional |
| 5 Crop-share and flex settlement | stage-5-crop-share-and-flex-settlement.md | Partially functional |
| 6 Pasture terms | stage-6-pasture-terms.md | Fully functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `createLeaseAgreement / LEASE_TERM_LENGTH_DAYS / payableLeaseInstallmentCents / leaseRentDueToday / cropShareSettlement / leaseStructureSettlement / settleDueCropShare / CROP_SHARE_KIND / flexLeaseRentCents / leaseImprovementCompensationCents / renegotiateLeaseRent / renewLeasesOnNoticeDay / settleLeaseAuction` | `src/farmbench/engine/lease-engine.ts (:1189 renew, :1220+ settle)` |
| `leaseRenews / leaseNoticeRequiredDay / cropShareSettlementCents / missedNoticeRecurrenceDay` | `src/farmbench/engine/leases.ts` |
| `leaseInstallments` | `src/farmbench/engine/lease-shared.ts` |
| `flexLeaseRentWithTriggerCents / cropShareFiftyFiftyCents / grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts` |
| `leasesToolEntries / landAuctionsToolEntries` | `src/farmbench/tools/registry/leases.ts:222 / land-auctions.ts:117` |
| `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts:282` |
| `settlementSweepsNight` | `src/farmbench/engine/finance/lending-night.ts` |
| `createFinanceSystem` | `src/farmbench/engine/finance-system.ts` |
| `acreageReportKey` | `src/farmbench/engine/programs.ts` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 4. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
