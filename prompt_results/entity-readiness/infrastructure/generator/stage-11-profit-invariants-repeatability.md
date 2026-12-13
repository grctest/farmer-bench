# Stage 11 — Profit, invariants and repeatability

**Result: Not verifiable (economics).** Technical repeatability is source-supported; no fixed-seed entity-level economics evidence exists.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Registration cost | 100,000c, NAV-neutral (cash −100,000, structures +100,000) | `infrastructure-service.ts:85-94`; `scoring-nav-helpers.ts:35-48` | source-verified |
| Repair cost | 15,000c per repair | `infrastructure-assets.ts:758-766`; `tools/registry/infrastructure.ts:200` | source-verified |
| Inspection cost | no cash; one phase round | `tools/registry/infrastructure.ts:231-269` | source-verified |
| Fuel cost | ~1 L per carried outage night at 20 kW, priced through `fuelDeliveryCostCents` | `power-system.ts:329-356`, `:363-392` | source-verified |
| Benefit: backup power | keeps automation running during outages; the grid-outage background roll is 25%/year × 3 days and the catalog `power_outage` event adds 0.20/year | `power-system.ts:92-96`; `events.ts:1249-1258`; `catalog/data/events/events.json` | source-verified |
| Benefit: theft/housing/storage | none for a generator | stages 4/6 | source-verified |
| Invariants | `assertInfrastructureState` runs in the hub every validated Night and on snapshot reads | `state/invariants.ts:207`; `infrastructure-assets.ts:3073-3140` | source-verified |
| Persistence | registration, inspection, failure and event stamps persist; power fuel persists in `extendedSystems.power` | `infrastructure-assets.ts:181-212`; `power-system.ts:28-53` | source-verified |
| Annual clock | `lastInspectedYearIndex` makes the next cycle due next year (with H-01) | `infrastructure-service.ts:103-115` | source-verified |

## Economics

The generator is the one infrastructure entity with a plausible operating return: it keeps powered automation alive through roughly three outage days a year, at a ~100,000c capital cost (NAV-neutral) plus fuel and a 15,000c repair. Whether that return is positive depends on the automation revenue at risk, which this audit did not measure. **Economics: not verifiable**; no fixed-seed run was executed. Technical support is partially functional (H-01, H-02, M-01, M-02, M-03).

## Invariants and repeatability

The persisted asset and power state are invariant-checked and survive day-365 rollover. Repeat-year defects: H-01 (overdue arithmetic) and H-02 (storm stamp keyed by event family). The cap is enforced only by the invariant (M-01). No second-year run was executed.
