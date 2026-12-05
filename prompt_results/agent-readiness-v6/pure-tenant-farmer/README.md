# 20 — Pure tenant farmer (lease-only, zero owned acres)

- **Verdict: Partially functional**
- **Technical:** Partially supported — lease acquisition/materialization, fixed-rent Night, crop-share/flex scheduling, notice/renewal and acreage seams all exist with live callers (source-verified); possession-release, mid-year installment and payable-amount defects below block a Fully functional verdict.
- **Economic:** Not verifiable for this persona (runtime NOT re-probed). Committed-artifact `README.md:3` scripted reference is a different (landed) driver and unprofitable on seeds 1–3; it neither proves nor disproves tenant viability.
- **Audit basis:** seed example `1` (label only, not run) · single ruleset · opening: canonical `standard` — source-verified its only opening parcel is already `tenure:'leased'` (`engine/scenario.ts:581-589`, starting lease :573), i.e. **zero owned acres is the shipped opening, no tenant scenario id needed** · 365-day horizon.
- **Evidence:** source-verified (current source read/grep) / committed-artifact (README/CHANGELOG/lat.md) / historical (prompt-note IDs re-checked) / runtime-probed = none.
- **lat.md read:** `land-water.md` (103 lines, full), `tool-catalog.md`, `tool-plumbing.md`, `scheduler.md` (partial) + README/CHANGELOG. Prompt-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md` do not exist directly under `lat.md/` (see verification.md).

## Stages
| # | Stage | Verdict (source) |
|---|---|---|
| 01 | Orientation / reaching zero-owned | Pass |
| 02 | Lease acquisition | Pass with Low defect |
| 03 | Farming leased acres | Pass (source) |
| 04 | Rent & settlement | Partial — F20-01/F20-03 |
| 05 | Renewal & exit | Partial — F20-02/F20-04 |
| 06 | Compliance & acreage | Pass (source) |
| 07 | Profit & repeatability | Partial — F20-05; economics unverified |

## Headline findings
- **High F20-02** — `tools/registry/leases.ts#terminate_lease` + `engine/lease-engine.ts#renewLeasesOnNoticeDay`: termination flips only the agreement; leased parcel/field stay possession-attached and plantable rent-free.
- **High F20-03** — `engine/finance/obligations-night.ts#leaseRentNight` (days 1/215 only) + `engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS=[1,215]`: a lease created after day 215 owes zero rent that year; after day 1, only the second installment ever posts.
- **Medium F20-01** (historical F20-01 revised) — kind filter now *includes* `crop_share_settlement` via alias, but scheduled `amountCents` is gross revenue (crop-share) / floor rent (flex), not landlord cents.
- **Medium F20-04** — `engine/scoring.ts#contractedLeaseRentCents`: flex/crop-share remaining rent excluded from NAV and fixed paid-flags are calendar-derived.
- **Medium F20-05** — parcel-less agreements silently skipped by renewal pass (`renewLeasesOnNoticeDay:1347`).
- **Low F20-06** — default `leaseId=LEASE-${count+1}` can collide with caller-supplied ids.
