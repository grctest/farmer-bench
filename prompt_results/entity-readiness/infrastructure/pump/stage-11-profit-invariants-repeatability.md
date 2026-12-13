# Stage 11 — Profit, invariants and repeatability

**Result: Not verifiable (economics).** Technical repeatability is source-supported; no fixed-seed entity-level economics evidence exists.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Registration cost | 100,000c, NAV-neutral (cash −100,000, structures +100,000) | `infrastructure-service.ts:85-94`; `scoring-nav-helpers.ts:35-48` | source-verified |
| Repair cost | 15,000c per repair | `infrastructure-assets.ts:758-766`; `tools/registry/infrastructure.ts:200` | source-verified |
| Inspection cost | no cash; one phase round | `tools/registry/infrastructure.ts:231-269` | source-verified |
| Benefit: stock water | a failed pump zeros supply; a healthy pump keeps the existing system at factor 1 (no gain over not owning one) | `water-operations.ts:291-306` | source-verified |
| Benefit: irrigation | a failed pump refuses new orders; no gain over not owning one | `field-work-irrigation-gates.ts:46-66` | source-verified |
| Benefit: theft | none (`THEFT_UPLIFT_BY_ASSET` covers fence/gate only) | `farm-security.ts:76-78` | source-verified |
| Benefit: power | none (no pump reference in the power system) | `power-system.ts` | source-verified |
| Invariants | `assertInfrastructureState` runs in the hub every validated Night and on snapshot reads | `state/invariants.ts:207`; `infrastructure-assets.ts:3073-3140` | source-verified |
| Persistence | registered year, inspection, failure and event stamps persist; nothing resets at day 365 | `infrastructure-assets.ts:181-212` | source-verified |
| Annual clock | `lastInspectedYearIndex` makes the next cycle due in the next year (with the H-01 arithmetic defect) | `infrastructure-service.ts:103-115` | source-verified |

## Economics

Owning a pump is a liability-dominated choice: the water system already works with no pump asset (`infrastructureServiceFactor` returns 1 when no matching asset exists), while a registered pump can fail and zero stock water. Registration is NAV-neutral and repair costs 15,000c with no theft, power or housing benefit. The pump entity is therefore **not economically viable** on the source numbers, and **not verifiable** as a measured result: no fixed-seed run was executed. This is separate from technical support, which is partially functional (H-01, H-02, H-03, M-01, M-02, M-03).

## Invariants and repeatability

The persisted shape is invariant-checked and survives day-365 rollover. Repeat-year defects: H-01 (overdue arithmetic) and H-02 (storm stamp keyed by event family). The cap is enforced only by the invariant (M-01). No second-year run was executed.
