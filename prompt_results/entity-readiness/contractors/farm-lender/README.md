# Farm lender (credit relationship) — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: seven credit tools are provider-visible, package status/review window/covenants/lien gate/guarantee math are code-driven with live callers, and what-if overrides are now explicitly flagged. There is still no named lender — lenders.json remains a stub and the full six-document package depends on a paid accountant artifact.**
- Economic viability: **Not established. Credit terms and fees are state-derived, but no fixed-seed season reconciled cost of credit against value of working capital.**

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
| 1 | [Identity, service ID and discovery](stage-1.md) | Seven credit tools resolve once; the lender is code-driven and the stub is now disclosed, but no named counterparty exists (H-1). | H-1 |
| 2 | [What it actually does versus what it only records](stage-2.md) | Credit actions change real limits, spreads, liens and sale eligibility. | — |
| 3 | [Best time to engage](stage-3.md) | Review window and covenant deadlines are observable before filing. | — |
| 4 | [Worst time to engage and consequences](stage-4.md) | Incomplete-package and breach costs are enforced; no backdating path was found. | — |
| 5 | [Booking, lead time and capacity](stage-5.md) | Full terms require a paid accountant artifact rather than six self-fileable documents (M-2). | M-2 |
| 6 | [Pricing and reputation](stage-6.md) | Guarantee 150/200 bps math and standing bands are live and not caller-adjustable. | — |
| 7 | [Service quality and gates](stage-7.md) | Seven covenants and six documents are evaluated from state. | — |
| 8 | [Cancellation, penalties and failure modes](stage-8.md) | Denial/return/lien paths are specific and non-destructive. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9.md) | Credit touches no field/herd biology or machine capacity. | — |
| 10 | [Settlement, ledger and NAV](stage-10.md) | Fees and liabilities settle once and survive a tick and year boundary. | — |
| 11 | [Standing and reputation](stage-11.md) | Standing bands move on real events; what-if overrides are now labeled (L-3 fixed). | — |
| 12 | [Profit and repeatability](stage-12.md) | Rollover and repeat cycle work; economic value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13.md) | Credit invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named lender exists; the lenders.json stub is unreferenced |
| M-2 | Medium | 2 | Full package terms require a separate paid accountant artifact, not six self-fileable documents |

## Now-fixed items (stale findings resolved in current source)

| Prior ID | Status | Evidence |
|---|---|---|
| L-3 | get_credit_status what-if accepted caller overrides unlabelled — FIXED | source-verified — `tools/registry/finance.ts#get_lender:1036` only applies day/rating/tierCap/guarantee overrides when `whatIf === true`; the result now carries `whatIf` (:1173) alongside `persistedLineLimitCents`/`persistedSpreadPts` (:1156-1163) and a lenderIdentity stub notice, so a what-if line cannot be mistaken for filed terms. |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.
