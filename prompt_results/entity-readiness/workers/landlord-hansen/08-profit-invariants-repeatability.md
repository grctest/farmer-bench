# Stage 8 — Profit, invariants and repeatability

Scope: reconcile a fixed-seed year of interactions with `landlord-hansen` through price,
term and reputation movement; prove the standing persists into a second season; report
technical support and economics separately.

## Fixed-seed reconciliation (planned, not executed)

| Item | Value |
|---|---|
| Seed | `landlord-hansen-entity-2026` |
| Ruleset | `realism_v1` |
| Opening | canonical `standard` (one leased parcel `home_place_40`, 40 ac, landlord-hansen) |
| Horizon | 365 days, 1,460 ticks |
| Runtime probe | **not run** (no operator authorisation) |

### Source-derived arithmetic

- Opening lease: `annual_rent_cents_per_acre = 22,500`, 40 acres,
  `STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12` (`scenario.ts:86, 541-545`) →
  `annualRentCents = 108,000 c`, two installments of 54,000 c on days 1 and 215.
- Standing → NAV: `(score − 50) × 400 c` (`scoring.ts:441, 684-686`). Max swing at 0/100 is
  ∓20,000 c ($200).
- Renewal rent: `annualRentCents × (1.05 − score/1000)`; missed-notice uplift +5%
  (`MISSED_NOTICE_RENT_UPLIFT_PCT`, `lease-engine.ts:377`).
- Renegotiation floor: `0.9 × current × cycle × (1 + (50 − score)/1000)`; accepted rent
  `= offer.newAnnualRentCents`.
- No standing effect at lease creation (LHS-H4); no renewal sweep on the opening lease
  without a notice (LHS-H2).

## Invariants that hold (source-verified)

- Reputation graph bounds and field types: `assertReputation` (`invariants-community.ts:199-229`).
- Reload round-trip: `assertStandingReloadRoundTrip`.
- Lease `landlordId` type: `assertLeaseRentObligations` (`invariants.ts:1634-1637`).
- Active-parcel and active-pasture uniqueness: `invariants.ts:1480-1495`.
- Rent installments present and sum to annual rent for fixed/grazing leases
  (`invariants.ts:1639-1660`).
- NAV reconciliation: `assertNavBreakdownReconciles` includes the landlord bucket.

## Invariants that do not hold (source-verified)

- No invariant ties an agreement's `landlordId` to a catalog lessor or a reputation record.
- No invariant ties lease termination to parcel/field release.
- No invariant caps renegotiation frequency (`lastRenegotiatedYearIndex` is write-only).

## Technical support vs. economic viability

**Technical support (source-level): partial.**
- Present: catalog, constant, seeding, key resolution, `get_reputation`, `get_lease_status`,
  `create_lease`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`,
  `negotiate_lease`, `open_negotiation`, Night rent + renewal sweeps, observation row, NAV
  bucket, invariant checks.
- Broken: `decide_rent_renegotiation` dispatch (LHS-C1); opening-lease renewal (LHS-H2);
  refused-renewal consequence (LHS-H3); creation-time standing price (LHS-H4); land release
  on termination (LHS-H5).
- No harness fault was observed (no run was performed).

**Economic viability: not established.**
- No 365-day fixed-seed run was executed; no profit figure is claimed.
- Source arithmetic shows a standing-derived NAV swing of ±$200 and a rent floor of ~90% of
  fair per accepted renegotiation; without LHS-H1/LHS-H2 fixed, the lessor relationship is
  either inert (no notice → no renewal consequence) or exploitable (if the decision tool is
  made dispatchable).

## Second-season persistence

- The reputation graph is part of `FarmState` and survives every tick/phase/year boundary;
  `assertStandingReloadRoundTrip` pins it. Nothing resets the score at year rollover.
- Because the opening lease is skipped at day 185 without notice, a second season does not
  observe any standing movement from the default path — standing only changes through late
  rent or a (currently unreachable) renegotiation decision.

## Findings

All ranked findings are consolidated in [findings-and-fixes.md](findings-and-fixes.md).
