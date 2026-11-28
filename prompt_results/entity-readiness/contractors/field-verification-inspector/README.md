# Field verification inspector — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: all eight check kinds are admitted, evaluateVerificationCheck reads persisted work-order effect data, and the clean-audit credit is now gated on a recorded rework completion before a later PASS can clear an ISSUE (H-1 fixed). verify_field still builds an inline synthetic work order that bypasses capacity/qualification.**
- Economic viability: **Not established. Credit and rework cost are state-derived, but no fixed-seed season valued the effort to keep every gate clean.**

This is a source-only audit of one narrow entity. No dispatcher probe, `bun test`, full check chain, or live model provider was run; runtime success is not claimed. Every stale finding was re-verified against current `src/`; resolved items are marked FIXED under [findings-and-fixes.md](findings-and-fixes.md).

## Persona / fixed parameters

| Parameter | Value |
|---|---|
| Seed | `1 (fixed; used only for source-level control-flow/arithmetic reasoning)` |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (CANONICAL_OPENING_ID) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime re-probe | Not authorized — not performed |

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-01-identity-discovery.md) | Two tools resolve once and all eight kinds are admitted; docs still list six (L-2). | L-2 |
| 2 | [What it actually does versus what it only records](stage-02-effective-outcome-vs-record.md) | Outcome is computed from persisted effect data and gates rework and credit. | — |
| 3 | [Best time to engage](stage-03-best-time-to-engage.md) | Condition, dig-skill and moisture gates are visible and enforced before filing. | — |
| 4 | [Worst time to engage and consequences](stage-04-worst-time-and-gate-consequences.md) | A later PASS requires a recorded rework completion to clear an ISSUE (H-1 fixed). | — |
| 5 | [Booking, lead time and capacity](stage-05-booking-lead-time-capacity.md) | verify_field creates an inline synthetic WO that bypasses capacity (M-1). | M-1 |
| 6 | [Pricing and reputation](stage-06-pricing-and-reputation.md) | 5,000c credit pays only when every gate is clean and is not caller-adjustable. | — |
| 7 | [Service quality and gates](stage-07-service-quality-and-gates.md) | Eight kinds have live comparison paths; ecosystem credits need operations-log evidence. | — |
| 8 | [Cancellation, penalties and failure modes](stage-08-cancellation-penalties-failures.md) | Failed checks give an actionable rework path and specific codes. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-09-interaction-with-fields-herds-machines-staff.md) | Verification reads effects but binds no new capacity; the inline WO bypass remains (M-1). | M-1 |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Credit posts once and survives a tick and year boundary. | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Standing-neutral beyond the credit. | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | A second inspection cycle works; economic value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-guard-paths-365-day.md) | Verification invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 5 | verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity |
| L-2 | Low | 1 | Compliance docs list six check kinds while the tool admits eight |

## Now-fixed items (stale findings resolved in current source)

| Prior ID | Status | Evidence |
|---|---|---|
| H-1 | Clean-audit credit let a later PASS supersede an ISSUE — FIXED | source-verified — `engine/verification.ts#verificationFieldsFor:808-846` now computes `openIssue` over the crop year and only treats an ISSUE as cleared when a later record for the same workOrderId/checkKind carries `reworkComplete === true`; it also checks `yearMissingRecords` and all outcomes PASS. `cleanAuditCreditCents:851-852` is gated on that auditReady result, so an unsubstantiated recheck no longer mints the 5,000c credit. |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.
