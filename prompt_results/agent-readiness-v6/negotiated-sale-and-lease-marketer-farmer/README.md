# The negotiated-sale-and-lease marketer farmer

Static, source-first audit for `prompts/scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md`.
The pre-remediation audit was derived on 2026-12-28 from the `src/farmbench/`
implementation and the non-test `lat.md/` design surface. Remediation was
re-verified on 2026-12-31.

## Overall verdict (current, 2026-12-31)

**Implemented and verified — ready for this narrow strategy.**

Every open finding from the audit (NEG-02 through NEG-09) is fixed at its root
cause, NEG-01 re-verified resolved, and the fixes are covered by a passing
regression suite in
`tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts`
(16 tests, 0 failures). The lease negotiation now quotes, agrees, settles and
collects rent in one consistent per-acre unit; accepted sessions expire before
binding and appear on the named deadline wall; the negotiated sale outlet goes
through the shared lot settlement guard; higher standing always favours the
farmer on both sides of the deal; and lease standing resolves the named lessor.

- **Technical support:** Exposed, reachable, and executed through the public
  tools; the lease and sale settlement edges are now consistent.
- **Economic viability:** The unit mismatch and the inverted reservation
  direction are gone; terminal profitability is still not claimed because no
  fixed-seed dispatcher run was executed (see verification.md).

## Current stage verdicts

| Stage | Verdict | Principal evidence |
|---|---|---|
| 1. Session opening | Implemented and verified | `open_negotiation` reaches `createNegotiationSession`; lease mark is per-acre; named landlord standing resolves; duplicate session ids rejected |
| 2. Counterquotes | Implemented and verified | `submitNegotiationOffer`/`counterQuoteForRound` state-driven; reservation spread now follows standing in the farmer's favour (NEG-05) |
| 3. Relationship | Implemented and verified | Standing read at open, +2 memory per countered round; named landlord standing used for lease subjects (NEG-07) |
| 4. Acceptance | Implemented and verified | One-time crop sale through the shared lot settlement guard (NEG-04); lease binds the agreed per-acre rate × acres (NEG-03); late-bound lease collects the missed installment (NEG-06) |
| 5. Expiry | Implemented and verified | Night sweep + sale and lease settlement expiry checks (NEG-02); accepted sessions appear on the named deadline wall (NEG-08) |

## Finding register (current)

| Id | Severity | Status | Evidence |
|---|---|---|---|
| NEG-01 | — | Resolved (re-verified) | `catalogSubjectMarkCents` lease branch; `NEG-01` test |
| NEG-02 | High | Implemented and verified | `settle_negotiated_lease` expiry guard; `NEG-02` test |
| NEG-03 | Critical | Implemented and verified | per-acre lease mark + settlement; `NEG-03` test |
| NEG-04 | High | Implemented and verified | `lotSettlementGuard` in `settle_negotiated_sale`; `NEG-04` tests |
| NEG-05 | High | Implemented and verified | inverse relationship factor for reservation spread; `NEG-05` tests |
| NEG-06 | Medium | Re-verified + covered | `leaseRentNight` backfill; `NEG-06` test |
| NEG-07 | Medium | Implemented and verified | named landlord standing resolution; `NEG-07` tests |
| NEG-08 | Low | Implemented and verified | accepted-session deadline wall; `NEG-08` tests |
| NEG-09 | Low | Re-verified + covered | duplicate session id `ALREADY_EXISTS`; `NEG-09` test |

## Verified commands (2026-12-31)

- `bun test tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts` — 16 pass, 0 fail
- `bun test tests/unit/engine/negotiation-options-marketing.test.ts` — 9 pass, 0 fail
- `bun test tests/unit/entity-readiness/workers-landlord.test.ts` — 28 pass, 2 pre-existing LAND-06 fails (see below)
- `bun test tests/standing-pricing.test.ts` — 5 pass, 1 pre-existing lender-interest fail (see below)
- `bun test tests/unit/agent-sales-readiness-v2-negotiated-sale.test.ts` — 6 pass, 0 fail
- `bun test tests/lease-settlement.test.ts` — 7 pass, 0 fail
- `bunx biome check` on all touched files — no errors

Two unrelated, pre-existing failures exist outside this report's scope:
`workers-landlord.test.ts` LAND-06 (abstract `landlord` reputation key write
versus read aliasing, present in `HEAD`) and `standing-pricing.test.ts` lender
interest accrual. See findings-and-fixes.md for details.

## Deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — audit findings plus implementation status
- [verification.md](verification.md)
- [stage-1-session-opening.md](stage-1-session-opening.md)
- [stage-2-counterquotes.md](stage-2-counterquotes.md)
- [stage-3-relationship.md](stage-3-relationship.md)
- [stage-4-acceptance.md](stage-4-acceptance.md)
- [stage-5-expiry.md](stage-5-expiry.md)

---

## Pre-remediation audit snapshot (2026-12-28)

The following is the original audit evidence, preserved as a historical record.

**Original verdict: Blocked — not production-ready for this narrow strategy.**

The public session surface, redaction, counterquote engine, relationship memory,
one-time crop-sale settlement, and Night expiry sweep were present in source.
However, the negotiated-lease path was economically broken by a total-vs-per-acre
unit mismatch, could settle an accepted session after expiry, and the negotiated
sale outlet bypassed the shared lot settlement guard.

| Item | Recorded value |
|---|---|
| Seed | `"3"` (fixed analysis seed; no dispatcher run performed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` |
| Difficulty | `standard`, full observability |
| Horizon | 365 days, 1,460 quarter-day ticks |
| Phase clock | morning / afternoon / evening / night; 10 interactive rounds each in M/A/E |
| Runtime probe | not performed at audit time |

### Pre-remediation stage verdicts

| Stage | Verdict | Principal evidence |
|---|---|---|
| 1. Session opening | Source-supported, not runtime-verified | `open_negotiation` reaches `createNegotiationSession`; lease mark branch present (prior NEG-01 resolved) |
| 2. Counterquotes | Source-supported with relationship-boundary defect | reservation spread responded to standing in the wrong direction (NEG-05) |
| 3. Relationship | Partially functional | NEG-05, NEG-07 |
| 4. Acceptance | Blocked | NEG-04, NEG-03, NEG-06 |
| 5. Expiry | Partially functional | NEG-02, NEG-08 |

### Pre-remediation finding register

| Id | Severity | Status |
|---|---|---|
| NEG-01 | — | Resolved in current source |
| NEG-02 | High | Open — accepted lease session can bind after expiry |
| NEG-03 | Critical | Open — negotiated lease rent unit mismatch and double scaling |
| NEG-04 | High | Open — negotiated sale bypasses shared lot settlement guard and grade settlement |
| NEG-05 | High | Open — relationship factor moved the hard reservation threshold in the wrong direction |
| NEG-06 | Medium | Open — negotiated lease bound after an installment day never collects it |
| NEG-07 | Medium | Open — new-parcel lease negotiation resolved generic landlord standing |
| NEG-08 | Low | Open — accepted sessions had no named-deadline alert |
| NEG-09 | Low | Open — caller-supplied duplicate session id accepted |

### Original evidence classes

- **source-verified:** every claim about files, symbols, registrations, schemas,
  handlers, mutations, Night callers, scoring, and arithmetic.
- **committed-artifact:** not used.
- **runtime-probed:** none at audit time.
- **historical:** prior finding ids retained only as labels.

### Original audit guardrails

No files under `src/`, `tests/`, `catalogs`, configuration, or `lat.md/` were
modified during the 2026-12-28 audit. `prior/` and `probes/` were left untouched.
No test suite, full check chain, or live model provider was run at audit time.
