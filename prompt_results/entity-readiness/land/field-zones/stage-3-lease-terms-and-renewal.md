# Stage 3 — Lease terms and renewal

## Verdict

**Partially functional.** Term structure, installment timing, crop-share/flex settlement and the
day-185 notice renewal are live. A missed notice is a real deadline event (a rent uplift with a
named renegotiation path), and renegotiation requests really expire after 14 days. The residual
gap is that the "deadline" is a notice window rather than termination: a missed notice never ends
the lease, it rolls it forward with `MISSED_NOTICE_RENT_UPLIFT_PCT`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Notice day | `lease-shared.ts#LEASE_NOTICE_DAY` | source-verified | `185`; `leaseNoticeRequiredDay()` returns it |
| Missed-notice rollover | `lease-shared.ts#missedNoticeRecurrenceDay` | source-verified | consumed by `renewLeasesOnNoticeDay` for the next `renewalDay` |
| Instalment days | `lease-engine.ts#LEASE_INSTALLMENT_DAYS` | source-verified | `[1, 215]`; used by Night rent settlement and the scoring lease-rent liability |
| Rent split | `lease-engine.ts#splitLeaseRent` | source-verified | halves annual rent into the two installments (called from `createLeaseAgreement` and the schedule builder) |
| Rent due today | `lease-engine.ts#leaseRentDueToday` | source-verified | called by `settleLeaseRentForDay` (`lease-engine.ts:468`) |
| Flex rent | `lease-engine.ts#flexLeaseRentCents` | source-verified | called from `leaseStructureSettlement` (`:606`) |
| Crop-share split | `leases.ts#cropShareSettlementCents` → `lease-engine.ts#cropShareSettlement` | source-verified | consumed by the `settle_crop_share` schedule path (`registry/leases.ts:2178`) |
| Night crop-share settlement | `lease-engine.ts#settleDueCropShare` | source-verified | called from `finance/lending-night.ts:177` |
| Structure settlement | `lease-engine.ts#leaseStructureSettlement` | source-verified | called from `registry/leases.ts:2024` |
| Day-185 renewal | `lease-engine.ts#renewLeasesOnNoticeDay` | source-verified | called from `finance/lending-night.ts:178` |
| Negotiated rent | `lease-engine.ts#renegotiateLeaseRent` | source-verified | called from `request_rent_renegotiation` (`registry/land-auctions.ts:872`) |
| 14-day expiry | `lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS` | source-verified | `14`; `expireRentRenegotiations` sweep live via `financial-lifecycle.ts:354` and `obligations-night.ts:401` |
| Lease-notice alert | `observe-alerts.ts` (`lease_notice` deadline) | source-verified | deadline row with `enablingTool: give_lease_notice`; renewal row with `get_lease_status` |

## End-to-end trace

- **Public tools / actions / schemas** — `create_lease` / `create_lease_agreement`
  (`lease-engine.ts#createLeaseAgreement`), `give_lease_notice`, `terminate_lease`,
  `settle_crop_share`, `get_lease_status`, `request_rent_renegotiation`. Each is a registered
  entry in `registry/leases.ts#leasesToolEntries` or
  `registry/land-auctions.ts#landAuctionsToolEntries` with closed argument schemas; the
  landlord/tenant split and rent are derived from persisted agreement state.
- **Registration and availability predicate** — leases tools are phase `*`/interactive with no
  active-domain prerequisite; `request_rent_renegotiation` is in the same land-auction group and
  resolves `leaseId` via the `TOOL_ARG_ALIASES` alias (`lease_id`).
- **Handler** — `createLeaseAgreement` builds the agreement and calls `splitLeaseRent`; the
  renegotiation handler calls `renegotiateLeaseRent`, which prices from the commodity cycle and
  landlord standing and decides accept/refuse from persisted state.
- **Engine mutation** — `renewLeasesOnNoticeDay` updates `leases.agreements` (rent, notice/renewal
  metadata), mirrors a parcel rent change into `land.parcels[].annualRentCents`, clears the
  consumed notice entries from `programsState.applications`, adjusts reputation and appends a
  `LEASE_RENEWAL` notice. `settleDueCropShare` releases the reserved crop-share lot and posts the
  landlord/tenant settlement.
- **Scheduler / Night caller** — `finance/lending-night.ts:177-178` calls `settleDueCropShare`
  then `renewLeasesOnNoticeDay` each night. `expireRentRenegotiations` runs in the financial
  lifecycle sweep and in `finance/obligations-night.ts:401`.
- **Persisted state and invariants** — `leases.agreements[]` (`LeaseAgreement`, structure, annual
  rent, notice/renewal day/year, `terminated`), `land.parcels[]`, `landAuctions.renegotiations[]`
  (status `pending|accepted|refused|expired`), `programsState.applications[]` (notice entries),
  `notices[]`. `invariants-sensing-marketing-water.ts` validates renegotiation statuses.
- **Observation / alert** — `observe-alerts.ts` emits a `lease_notice` deadline and a
  `lease_renewal` deadline per active lease, each with its enabling tool; `get_lease_status`
  publishes pending crop-share/flex settlements (`pendingLeaseSettlements`).
- **Ledger / NAV settlement** — `contractedLeaseRentCents` in `scoring.ts:1650` prices remaining
  fixed lease rent from `LEASE_INSTALLMENT_DAYS`; rent installments post through the finance night
  path; crop-share and flex settle through the scheduled item `CROP_SHARE_KIND`.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass (all tools phase-accessible with no prerequisite) |
| Executed | pass (handlers, night callers and expiry sweep are all live) |
| Effective | partial — a missed notice produces a rent uplift and a renegotiation path, not termination |
| Observable | pass (`lease_notice`/`lease_renewal` deadlines, `get_lease_status`) |
| Settled / durable | pass (rent posts once; contribution is bounded; renegotiation expiry is idempotent) |
| Repeatable / economical | not re-probed |

## Findings

- **L-02** — the prompt's "missed notice is a real deadline loss" is only partly met: the deadline
  is a notice window with a penalty uplifts path, not a lease-loss event. Source behaviour is
  consistent with `lat.md/land-water.md`; this is a prompt-expectation mismatch rather than a code
  defect.
- **L-03** — `leaseImprovementCompensationCents` and `leaseEarlyTerminationCents` remain
  advisory-quote callers only, as documented; no production settlement path was found.

