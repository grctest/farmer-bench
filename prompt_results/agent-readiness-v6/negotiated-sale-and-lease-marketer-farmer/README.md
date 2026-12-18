# Negotiated-sale-and-lease marketer farmer — agent-readiness audit (v6)

Persona: an AI agent playing one full 365-day season through the public tool surface, running one
narrow strategy — **multi-round negotiation sets both the crop-sale price and the lease rent**,
instead of accepting posted bids. No existing persona exercises the reservation-price, relationship
and session-expiry rules across both domains.

**Overall verdict: Partially functional.**

- **Technical support: Partially functional.** Session opening, hidden reservation, seeded
  counterquotes, persisted relationship capital, sale settlement and the Night expiry sweep are
  real, registered, dispatched and state-mutating. Two material breaks remain: (1) the negotiated
  lease rent does not reach the binding lease (unit mismatch — a total annual price is clamped as a
  per-acre rate), so the agreed rent never binds; (2) the negotiated-sale outlet skips the lien,
  lot-hold/quarantine, byproduct and bushel-only gates every other grain outlet enforces.
- **Economic result: Not verifiable (source-only).** No 365-day run, dispatcher probe or live model
  provider was authorized or executed. Source arithmetic proves the lease-rent impossibility, but
  cannot prove persona profitability. The committed reference-year baseline is a different persona
  and its `44-negotiated-sale-farmer` lens is a `marketLens` price proxy, not a real-tool lane.

## Evidence basis (recorded on every artifact)

| Field | Value |
| --- | --- |
| seed | none executed (source-only; no seed consumed). Nominal framing only: seed `3`, the committed reference-lens seed. |
| rulesetId | `realism_v1` (`src/farmbench/engine/state/advanced-systems-state.ts#RulesetId`, `src/farmbench/engine/run-config.ts:233`) |
| opening scenario | `standard` (`CANONICAL_OPENING_ID` in `src/farmbench/engine/state/opening-scenarios.ts:23`) |
| horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY` in `src/farmbench/core/calendar.ts`) |
| probe | none. No `bun test`, no check chain, no live provider, no fixed-seed dispatcher probe (operator forbids tests and did not authorize a probe). Runtime behavior was **not re-probed**. |

Evidence classes used on every claim:

- **source-verified** — read from current `src/farmbench` in this checkout.
- **committed-artifact** — a dated committed doc/manifest (`lat.md/`, `docs/reference/**`), not executed here.
- **runtime-probed** — none in this audit.
- **historical** — prior-audit leads named in the task prompt only; they establish no current status.

## Stage documents

| Stage | Document | Verdict | Headline findings |
| --- | --- | --- | --- |
| 1 — Session opening | [stage-1-session-opening.md](stage-1-session-opening.md) | Partially functional | NSL-08 |
| 2 — Counterquotes | [stage-2-counterquotes.md](stage-2-counterquotes.md) | Partially functional | NSL-04, NSL-07, NSL-11 |
| 3 — Relationship | [stage-3-relationship.md](stage-3-relationship.md) | Fully functional | none open |
| 4 — Acceptance | [stage-4-acceptance.md](stage-4-acceptance.md) | Not functional | NSL-01, NSL-02, NSL-03, NSL-09 |
| 5 — Expiry | [stage-5-expiry.md](stage-5-expiry.md) | Partially functional | NSL-05 |

Cross-cutting deliverables: [findings-and-fixes.md](findings-and-fixes.md) (all 11 findings with an
exact file/symbol fix and a positive and negative regression scenario each) and
[verification.md](verification.md) (what was checked, how, and what remains unproven).

## Finding summary

| ID | Severity | One-line |
| --- | --- | --- |
| NSL-01 | High | Lease mark is an annual total but `settle_negotiated_lease` clamps it as a per-acre rate, so the agreed rent never binds (re-confirms NEG-01 at its current owner). |
| NSL-02 | High | `settle_negotiated_sale` skips the lien guard, lot hold/quarantine, byproduct and bushel-only gates that every other grain outlet enforces. |
| NSL-03 | Medium | Sale band and authoritative price use the raw market mark, bypassing grade-adjusted settlement; a `sample` lot settles at the raw mark while the response reports the agreed price. |
| NSL-04 | Medium | `make_negotiation_offer` provider schema omits `quantity`/`unit` and marks `priceCents` `readOnly`; offer-time quantity/unit validation is unreachable. |
| NSL-05 | Medium | Lease settlement has no live expiry re-check and accepted sessions carry no expiry deadline; residual of NEG-02. |
| NSL-06 | Medium | `get_negotiation_status` publishes an `acceptedBand` from the open-time mark while settlement uses the live mark. |
| NSL-07 | Medium | A below-threshold offer is `ACCEPTED` and only rejected at settlement, after the agent has committed the deal. |
| NSL-08 | Low | Duplicate `sessionId` and unknown subjects are rejected only by the invariant hub as an opaque `INVARIANT_VIOLATION`. |
| NSL-09 | Low | Public session projection omits `note`/settled state; a settled session still reads `accepted`. |
| NSL-10 | Low | No negotiation slice in observation; expiry deadline only for open sessions; the `negotiation` profit lever is gated on any field; committed lens is a price proxy. |
| NSL-11 | Low | `negotiation` is absent from both dry-run domain sets; `withdraw_negotiation` phase gating is inconsistent with the other negotiation tools. |

## Resolved since prior audit (do not re-report as open)

All items below were re-derived from current source; the dated audit's line numbers were leads only.

- **Reservation redaction centralized.** `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`
  projects a fixed public shape and never returns `reservationPriceCents` or `runSeed`. Confirmed **source-verified**.
- **Night expiry sweep wired.** `advanceFinancialLifecycles` calls `expireNegotiationSessions`
  (`src/farmbench/engine/financial-lifecycle.ts:215`), reached from `finance-system.ts:160` via
  `finance/lifecycle-night.ts#financialLifecyclesNight`. Confirmed **source-verified**.
- **Caller-forged values ignored.** `fairPriceCents`, `relationshipScore`, `bidSpreadFraction`,
  `reserve` echoed in `ignoredArgs` (`advanced-systems.ts:470-477`, `:548-554`, `:590-592`, `:766`,
  `:824-826`); `submitNegotiationOffer` reads the session's persisted fair price
  (`negotiation.ts:496`). Confirmed **source-verified**.
- **F108-01 — conceded rounds update relationship.** `submitNegotiationOffer` raises
  `relationshipScore` by 2 and recomputes `relationshipFactor` on a `COUNTERED` round
  (`negotiation.ts:567-581`); later rounds read the updated score. Confirmed **source-verified**.
- **NEG-01 as originally described — no `lease` branch.** Now present at
  `advanced-systems.ts#catalogSubjectMarkCents:154-164`; `open_negotiation` admits `subjectKind: 'lease'`
  (`:403`) and a `neg-landlord-standard` profile exists. The missing-branch form is **resolved**;
  the still-open economic defect at the current owner is NSL-01 above.
- **NEG-02 as originally described — accepted sessions never go stale.** `expireNegotiationSession`
  expires `accepted` as well as `open` sessions (`negotiation.ts:693-697`), and
  `settle_negotiated_sale` re-checks expiry at settlement (`advanced-systems.ts:626-650`). The
  described form is **resolved**; the lease-path/observability residual is NSL-05 above.

## Scope and method notes

- Scope was kept to the two-domain negotiation loop (crop sale + lease rent), the four-phase clock,
  work-order/Night wiring where it touches negotiation, and the public tool surface. Home life,
  succession, unrelated tech trees and hired-labour management were out of scope.
- Only the design docs named in the prompt were read (`lat.md/*.md` excluding `tests/` and
  `.cache/`, root `README.md`, `CHANGELOG.md`); `plans/` and `deferred/` were not read.
- Work was source-first: current source findings were derived before consulting the prior
  `agent-sales-readiness-v2/44-negotiated-sale-farmer` audit, which was used only to preserve
  finding-ID lineage and suggest probes.
- No source, test, catalog, configuration or `lat.md/` file was modified. No test command, check
  chain or live model provider was invoked. Runtime behavior was not re-probed.
