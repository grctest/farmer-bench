# Stage 11 — Profit, invariants and repeatability

**Result: Not verifiable (economics).** Technical repeatability is source-supported; no fixed-seed entity-level economics evidence exists.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Registration cost | 100,000c once; NAV asset +100,000c, so net wealth at registration is ~0 (cash −100,000, structures bucket +100,000) | `src/farmbench/engine/infrastructure-service.ts:85-94`; `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Repair cost | 15,000c per repair (15% of the registration quote) | `src/farmbench/engine/infrastructure-assets.ts:758-766`; `src/farmbench/tools/registry/infrastructure.ts:200` | source-verified |
| Inspection cost | no cash charge; consumes a phase round | `src/farmbench/tools/registry/infrastructure.ts:231-269` | source-verified |
| Construct cost | order fuel/wear/labour priced by the scheduler; gain capped at 10 points per order | `src/farmbench/engine/scheduler/index.ts` (work-order costs); `infrastructure-assets.ts:1092-1095` | source-verified |
| Benefit: theft | failed gate multiplies theft loss by 1.06 (uplift 0.2 × (1 − 0.7)); catalog theft is 5%/year at low severity 2,500c → ~125c expected loss before deterrence, so ~7.5c/year from the gate | `src/farmbench/engine/farm-security.ts:76-95`; `src/farmbench/catalog/data/events/events.json:68-74` | source-verified |
| Benefit: pasture | a failed gate blocks pasture assignment, so a registered, healthy gate keeps that path open | `src/farmbench/engine/housing.ts:594-601` | source-verified |
| Other benefits | none: no field-access, storage-protection, housing or power service reads a gate | stages 4 and 6 | source-verified |
| Invariants | `assertInfrastructureState` runs in the hub on every validated Night and snapshot read; bounds condition/dueDay/ids/field/failure dates | `src/farmbench/engine/state/invariants.ts:207`; `infrastructure-assets.ts:3073-3140` | source-verified |
| Persistence across years | `registeredYearIndex`, `lastInspected*`, `failed*`, storm/flood stamps, construct id and notice stamps are persisted fields; nothing resets at day 365 | `src/farmbench/engine/infrastructure-assets.ts:181-212` | source-verified |
| Annual clock | `lastInspectedYearIndex` makes the next cycle due in the next year | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |

## Economics

Under a 365-day horizon the gate is a capital store with a negligible operating return: a 15,000c repair is many times the ~7.5c/year theft-uplift benefit, and the registration is NAV-neutral rather than an expense. Pasture access does not require owning a gate. The entity is therefore **not economically viable** as an investment on the source numbers alone, and **not verifiable** as a measured result: no fixed-seed entity-level run was executed in this audit. This is separate from technical support, which is partially functional (H-01, H-02, M-01, M-02, M-03).

## Invariants and repeatability

The persisted shape is invariant-checked and survives day-365 rollover: the due day is annual, the inspection/failure/event stamps persist, and the notice stamps are year-scoped. Two repeat-year defects are recorded: H-01 (overdue arithmetic) and H-02 (storm stamp keyed by event family). The asset cap is enforced only by the invariant (M-01). No second-year run was executed.
