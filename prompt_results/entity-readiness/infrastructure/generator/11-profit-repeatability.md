# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** for mechanics; **not runtime-probed** for any 365-day outcome.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registration, inspection, repair, refuel, outage, status tools all exposed |
| Reachable | PASS | source predicates admit the full loop (subject to GN-01 for outage extension) |
| Executed | PASS (source) | engine writers and Night callers linked statically |
| Effective | PASS (source) | power, NAV, notices and settlement mutate persisted truth |
| Observable and recoverable | PASS | status/alerts disclose next tools |
| Settled and durable | PASS (source) | invariants and snapshots survive ticks/year boundary by construction |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day run; technical support and economics reported separately |

## Source-derived arithmetic (not runtime proof)

- **Registration.** Generator basis `infrastructureRegistrationCostCents('generator') = 100_000c`; repair cost `round(cost × 0.15) = 15_000c`; due day 100; condition 100 at registration.
- **Inspection/night failure.** Inspection risk cap 0.95 with condition weight 0.3 and overdue 0.002/day; Night risk cap 0.9 with weight 0.2 and overdue 0.002/day; either failure costs `max(0, condition − 15)` condition plus the repair/write-down path.
- **Fuel/outage.** `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05`; registered `GENERATOR_REGISTRATION_KW = 20` → `generatorBurnForNight = max(1, round(20 × 0.05 × 100)/100) = 1 L/night`; registered `GENERATOR_REGISTRATION_FUEL_L = 100` → 100 nights at full capacity. `MAX_OUTAGE_DAYS = 30`, so a single registered fuel fill covers the maximum single outage. `GENERATOR_LOW_RESERVE_NIGHTS = 2` → alert when fuel < 2 L at full load. Refuel price `fuelDeliveryCostCents(litres)` = 120 c/L diesel + 15 c/L delivery (bulk tiers 500 L → 2%, 1,000 L → 5%): 100 L ≈ 13,500c; one outage night ≈ 135c; 30 nights ≈ 4,050c. These are source constants; no seed-dependent price/quote was re-probed.
- **Break-even framing (not a result).** Registration 100,000c + repair 15,000c + fuel ≈ 13,500c/100 L must be offset by avoided powered-automation output loss, avoided theft (powered cameras/controls), and grid-down continuity. Source shows the **channels** (automation.ts power gates, `theftNight` × `theftDeterrenceFactor`, NAV buckets) but not their seeded magnitudes on a 365-day run. Neither generic reference profitability nor one seed establishes entity profitability.

## Persistence, invariants and year boundary (source-verified)

- Condition, due day, `lastInspected*`, `failed*`, notice stamps, storm/flood stamps and `lastConstructWorkOrderId` all live on `InfrastructureAssetState` and survive ticks via immutable state replacement.
- `#assertInfrastructureState` (infrastructure-assets.ts:3021–3164) checks bounds, uniqueness, kind/field references and paired date stamps; it is called from `invariants.ts#assertStateInvariants:233` on night close (`tick.ts:83–120`, per `facade.ts#endPhase` cadence) and on snapshot reads. `assertPowerAvailabilityParity` (invariants-extra.ts:446–463) checks the opt-in power bucket.
- `#infrastructureOverdueDays` uses absolute year/day, so due-day/failure history and once-per-year notice suppression carry across the day-365 → year+1 roll; repair clears suppression stamps so a later failure is re-notified.
- A second cycle is mechanically supported: the same tools and Night passes run in year 1 with the persisted asset/power state; no per-year reset of condition/failure. Source-derived; not verified by a second seeded run.

## Technical support vs economic viability

| Dimension | Result |
|---|---|
| Technical support | **Present but not runtime-probed** — every stage has a live handler/writer/caller and persisted/invariant path; gaps GN-01/GN-02/GN-03 are local, not loop blockers. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher run was executed; source arithmetic gives cost channels but no realized avoided-loss figure. |

## Findings

- No new stage-specific finding. Carried findings: GN-01 (Medium), GN-02 (Medium), GN-03 (Low). No fixed-seed economics evidence remains a caveat, not a finding (the prompt forbids runtime probing here).

Back to the [pack index](README.md).
