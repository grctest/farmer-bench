# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Missing-record rework and verification extras price | `verify_field` | priced findings + rework hours | ledger posts | scheduler | verification outcomes | notices | cash/NAV once | scheduler-verification.ts#priceMissingRecord | source-verified |
| Blocked sales from certification/audit state | sale tools | certification gates at outlets | no sale when suspended | Night | certification seam | alerts | n/a | certifications.ts, market-sale-paths.ts | source-verified |
| Audit packet and clean-audit signals | `compile_audit_packet` | `compileInspectionPacket` live | no cash-only conduct effect | n/a | audit seam | packet | stewardship signal | labour-management.ts, scoring.ts#stewardshipSignals | source-verified |
| Year-boundary retention and persona profit | full season | no persona-pure A/B exists | n/a | Night passes | invariants | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Priced verification findings, missing-record rework and certification-driven sale blocks reach cash and NAV through the normal ledger path; `compile_audit_packet` and stewardship signals are live but conduct-only fields do not count as profit. Invariants preserve audit/verification seams across ticks and year boundaries. No fixed-seed persona-pure A/B isolates audit readiness, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial; economic viability is **not verifiable**.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
