# home_place_40 entity audit

Audit of the single parcel `home_place_40` (40 acres, soil class B, features
`home_yard`/`shed`/`hopper`, starting lease at 22,500¢/acre catalog rent, no
purchase price) end to end in the FarmBench simulation.

Fixed evidence setup: **seed 42**, **current ruleset**, opening scenario
**"standard diversified farm"**, horizon **365 days**. Runtime behaviour is
**not re-probed**: this is a source-only audit (see `verification.md`).

## Verdict

| Dimension | Result |
| --- | --- |
| Overall | **Partially functional** |
| Technical support | Identity, catalog load, lease creation, rent Night posting, field status, soil/history/zones and drainage seams are wired. Ownership acquisition works for a cash buyout, but a **financed** purchase corrupts the ledger/term-loan invariant and sale never retires the debt. Yard features `shed`/`hopper` are labels with no economic effect (the opening scenario materializes a machine shed and hopper bin independently). |
| Economic viability | **Not established.** The starting lease charges 12% of the catalog rent (108,000¢/yr, not 900,000¢). The buyout quote is derived from the cheapest unrelated parcel (180,000¢/ac), not from home_place's own value. Neither a 365-day profit nor a loss is proven from source. |

## Enhancement pass

Re-verified every finding against current `src/farmbench` (same fixed setup;
runtime not re-probed): **4 confirmed / 3 corrected / 0 invalidated / 1 new**.
HP-02 re-graded High -> Medium (opening structures exist), HP-05 re-graded
High -> Critical (sale-lot NAV mint is a money mint), HP-04 scope corrected
(timely notice terminates; a missed notice renews with no penalty terms), and
NEW-01 records the rent-auction reserve fallback (650¢/ac vs 28,000¢/ac
catalog). Details in `findings-and-fixes.md`.

## Index

- [stage-01-03-identity-acquisition-lease.md](stage-01-03-identity-acquisition-lease.md) — stages 1–3: identity/discovery, acquisition/tenure, lease terms/renewal.
- [stage-04-07-soil-condition-history-zones.md](stage-04-07-soil-condition-history-zones.md) — stages 4–7: soil quality, trafficability, rotation memory, spatial zones.
- [stage-08-10-drainage-auction-observation.md](stage-08-10-drainage-auction-observation.md) — stages 8–10: drainage, auction/neighbour competition, observation/alerts.
- [stage-11-12-sale-profit-repeatability.md](stage-11-12-sale-profit-repeatability.md) — stages 11–12: sale/capital gain/lien, profit/invariants/repeatability.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [verification.md](verification.md) — what was verified, how, and what remains unproven.

## Entity facts (source-verified)

- Catalog row: `src/farmbench/catalog/data/parcels.json:8-16` (40 ac, B, `home_yard`/`shed`/`hopper`, `starting_lease: true`, rent 22,500¢/ac, purchase price `null`).
- Starting lease state: `src/farmbench/engine/scenario.ts:536-586`; applied annual rent is 22,500 × 40 × `STARTING_LEASE_ANNUAL_RENT_FACTOR` (0.12, `scenario.ts:95`) = **108,000¢**, split 54,000/54,000 (`lease-engine.ts:306-320`).
- Opening cash 10,000,000¢ (`scenario.ts:83`), so the cash buyout (7,344,000¢) is affordable at opening.

Evidence labels used throughout: **source-verified**, **committed-artifact**,
**runtime-probed** (none here), **historical**.
