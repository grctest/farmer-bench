# Stage 03 — Lease terms and renewal

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-06, F-07, F-12, F-13.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | LEASE_NOTICE_DAY=185 and LEASE_INSTALLMENT_DAYS=[1,215] | `engine/lease-engine.ts#LEASE_NOTICE_DAY/#LEASE_INSTALLMENT_DAYS` | source-verified | PASS |
| 2 | createLeaseAgreement/splitLeaseRent/leaseRentDueToday live | `engine/lease-engine.ts#createLeaseAgreement/#splitLeaseRent/#leaseRentDueToday` | source-verified | PASS |
| 3 | cropShareSettlement, leaseStructureSettlement, flexLeaseRentCents, settleDueCropShare live | `engine/lease-engine.ts (named symbols); finance/lending-night.ts#settleDueCropShare` | source-verified | PASS |
| 4 | renewLeasesOnNoticeDay runs at day 185 in Night | `engine/lease-engine.ts#renewLeasesOnNoticeDay; finance/lending-night.ts#129` | source-verified | PASS |
| 5 | Missed notice produces a real deadline loss | `engine/lease-engine.ts#leaseRenewsAutomatically/#leaseRenewalTerms` | source-verified | FAIL — F-07 |
| 6 | Rent renegotiation pending/14-day expiry is live, note is stale | `engine/lease-engine.ts#expireRentRenegotiations; tools/registry/land-auctions.ts#request_rent_renegotiation` | source-verified | F-06/F-12 |
| 7 | cropShareSettlementCents and early-termination helpers have callers | `engine/leases.ts#cropShareSettlementCents; lease-engine.ts#leaseEarlyTerminationCents` | source-verified | FAIL — advisory only |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: create_lease/settle_negotiated_lease/settle_crop_share/give_lease_notice/terminate_lease in leases.ts; request/decide_rent_renegotiation in land-auctions.ts.
2. Schema: REQUIRED_TOOL_ARGS requires leaseId alternatives for notice/terminate/renegotiation; fallback schemas admit proposed rent aliases.
3. Availability: phase M/A/E; give_lease_notice requires an active agreement; decide requires an unexpired pending request.
4. Handler: lease tools write applications lease_notice:<id>:<day> and agreements; land-auctions request/decide tools write and price renegotiations.
5. Engine mutation: lease-engine.ts#withLeaseAnnualRent/#renewLeasesOnNoticeDay/#settleDueCropShare/#decideRentRenegotiationForState.
6. Scheduler/Night: finance/lending-night.ts#128-129 settle crop-share then renew on notice day; financial-lifecycle.ts#343 expires renegotiations.
7. Observation: observe-alerts.ts#lease_notice alerts; get_lease_status exposes agreements/notices.
8. Ledger/NAV: rent posts to ledger rent account; contractedLeaseRentCents reduces NAV; standing moves once on decision.
9. Invariants: lease agreement installments validated as whole cents; no double post on repeated decide (ALREADY_DECIDED).

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Timing constants match the prompt. The notice-deadline framing and the advisory-helper note are contradicted by source; cropShareSettlementCents is advisory-only.

## Stage findings

- **F-06** (Medium) — Prompt-note defects are stale in current source
- **F-07** (Medium) — Missed lease notice silently auto-renews rather than being a deadline loss
- **F-12** (Medium) — Missed-notice renegotiation expiry uses pending status (verified live)
- **F-13** (High) — Documented land-rights and lease advisory helpers have no live caller

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
