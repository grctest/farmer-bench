# Union representative (`union_rep` paid specialist) — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: SPECIALISTS identity, 5,000c fee, 1-day lag, 0.80/0.06 draw, Night reply, export schema, requestKey/brief dedup and the payroll gate are all live in current source. The advice still changes no wage or working-condition term and the routed letter calls the engine directly rather than the registered tool.**
- Economic viability: **Not established. The 5,000c fee buys an advisory confidence that can block `pay_payroll`; no wage/condition variable changes and no fixed-seed season was run to value it.**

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
| 1 | [Identity, service ID and discovery](stage-01-identity-discovery.md) | manage_consultation status is provider-visible in M/A/E; fee, lag and schema are visible before booking. | — |
| 2 | [What it actually does versus what it only records](stage-02-does-versus-records.md) | The advisory confidence gates payroll only; no wage or working-condition term changes (M-1). | M-1 |
| 3 | [Best time to engage](stage-03-best-time.md) | Fastest lag and visible deadline let the agent time the request before a pay decision. | — |
| 4 | [Worst time to engage and consequences](stage-04-worst-time-lag.md) | One-night resolution and same-day dedup are live (H-2 fixed); legacy replies never expire (L-1). | L-1 |
| 5 | [Booking, lead time and capacity](stage-05-booking-capacity.md) | Two entry paths can share a requestKey, but routing calls the engine directly (M-2). | M-2 |
| 6 | [Pricing and reputation](stage-06-pricing-reputation.md) | Fee is state-priced and refunded on cancel; not caller-adjustable. | — |
| 7 | [Service quality and gates](stage-07-service-quality-gates.md) | Low draw degrades advice to a payroll block rather than a wage outcome (M-1). | M-1 |
| 8 | [Cancellation, penalties and failure modes](stage-08-cancellation-failures.md) | Refund/duplicate codes are specific and non-destructive. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-09-interactions.md) | No work-order or crop/livestock mutation by a consultation. | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Single balanced posting per consult; cash/NAV derived from ledger. | — |
| 11 | [Standing and reputation](stage-11-standing-reputation.md) | Standing-neutral: no band moves from a labour consult. | — |
| 12 | [Profit and repeatability](stage-12-profit-repeatability.md) | Repeat booking reachable; economic value not established from source. | M-1 |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md) | Invariant seam covered; no 365-day run executed (source-only). | L-1 |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 2, 7, 12 | Advice gates payroll payment only; no wage or working-condition term changes |
| M-2 | Medium | 5, 8 | Routed union_notice invokes the engine directly, not the registered consult_union_rep tool |
| L-1 | Low | 4, 13 | Legacy union-rep replies without expiry stamps stay fresh forever |

## Now-fixed items (stale findings resolved in current source)

| Prior ID | Status | Evidence |
|---|---|---|
| H-1 | consult_union_rep exported schema omitted every handler argument — FIXED | source-verified — `tools/registry/consultation.ts:313-324` now declares a closed `inputSchema` with brief/question/requestKey/key/letterId and `anyOf` required brief|question; `registry.ts#exportToolSchemas` publishes it. The provider-facing representation can now express a legal call. |
| H-2 | Same-day duplicate booking / two-path double-charge — FIXED | source-verified — `consultation.ts:362-367` now uses `>= 0` in the identical-brief window and `#requestConsultation:345-355` dedups by requestKey; the routed letter (`letters.ts:56-58`) and direct tool (`registry/consultation.ts:330,337`) both pass a requestKey, so one grievance books and charges once. |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.
