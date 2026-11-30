# flex and crop-share lease farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — lease creation, state-derived rent/share math, notice tracking, Night renewal and settlement are live; notice keys leak across years, scheduled settlement ids can be reused after settlement, flex scheduled labels disagree with posted amounts, and a shortfall posts full rent without a receivable**. Economic viability is **Not verifiable by source alone**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
A lease-terms tactician picking fixed/flex/50-50 crop-share terms per parcel, hitting notice deadlines, renegotiating rent where triggers allow, and settling shares without dispute. Lease mechanics are the whole edge.

## Scope
Lease terms and settlement only. Land purchase/sale, production depth on the acres and marketing are out of scope except where a lease term directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Terms and acquisition | stage-2-terms-and-acquisition.md | Fully functional |
| Rent and renegotiation | stage-3-rent-and-renegotiation.md | Partially functional |
| Notices and renewal | stage-4-notices-and-renewal.md | Partially functional |
| Crop-share and flex settlement | stage-5-crop-share-and-flex-settlement.md | Partially functional |
| Pasture terms | stage-6-pasture-terms.md | Fully functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `createLeaseAgreement / LEASE_TERM_* / payableLeaseInstallmentCents` | `src/farmbench/engine/lease-engine.ts` |
| `leaseRentDueToday / cropShareSettlement / leaseStructureSettlement` | `src/farmbench/engine/lease-engine.ts (:475-500)` |
| `settleDueCropShare / CROP_SHARE_KIND` | `src/farmbench/engine/lease-engine.ts` |
| `flexLeaseRentCents / leaseImprovementCompensationCents / renegotiateLeaseRent / renewLeasesOnNoticeDay` | `src/farmbench/engine/lease-engine.ts (:1193+)` |
| `settleLeaseAuction` | `src/farmbench/engine/lease-engine.ts` |
| `leaseRenews / leaseNoticeRequiredDay / cropShareSettlementCents / missedNoticeRecurrenceDay` | `src/farmbench/engine/leases.ts, src/farmbench/engine/lease-shared.ts` |
| `leaseInstallments` | `src/farmbench/engine/lease-shared.ts` |
| `flexLeaseRentWithTriggerCents / cropShareFiftyFiftyCents / grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts` |
| `leasesToolEntries / landAuctionsToolEntries` | `src/farmbench/tools/registry/leases.ts, src/farmbench/tools/registry/land-auctions.ts` |
| `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts (:282-356)` |
| `acreageReportKey` | `src/farmbench/engine/programs.ts` |
| `scoreFarmRun / assertStateInvariants` | `src/farmbench/engine/scoring.ts (:968), src/farmbench/engine/state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **4**. Now-fixed/resolved since `b22a8a34`: **0** (none). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 4. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
