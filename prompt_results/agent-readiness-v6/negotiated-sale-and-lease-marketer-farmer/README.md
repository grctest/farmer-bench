# The negotiated-sale-and-lease marketer farmer

Static, source-first audit for `prompts/scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md`.
Re-derived on 2026-12-28 from the current `src/farmbench/` implementation and the
non-test `lat.md/` design surface (59 root files), plus root `README.md` and
`CHANGELOG.md`.

## Overall verdict

**Blocked — not production-ready for this narrow strategy.**

The public session surface, redaction, counterquote engine, relationship memory,
one-time crop-sale settlement, and Night expiry sweep are present in source.
However, the negotiated-lease path is economically broken by a total-vs-per-acre
unit mismatch, can settle an accepted session after expiry, and the negotiated
sale outlet bypasses the shared lot settlement guard. Those are not catalogue or
prompt-discovery issues; they change the strategy's money and eligibility.

- **Technical support:** Exposed, reachable, and mostly executed; the binding
  path is defective in the lease and sale settlement edges.
- **Economic viability:** Not established by this static audit. The lease unit
  mismatch alone can turn a negotiated rent into the published band maximum and
  multiply it by acreage a second time. A fixed-seed 365-day dispatcher run was
  not authorized or executed, so terminal profitability is not claimed.

## Fixed evaluation frame

| Item | Recorded value |
|---|---|
| Seed | `"3"` (fixed analysis seed; no dispatcher run performed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` |
| Difficulty | `standard`, full observability |
| Horizon | 365 days, 1,460 quarter-day ticks |
| Phase clock | morning / afternoon / evening / night; 10 interactive rounds each in M/A/E |
| Runtime probe | **not performed** (no operator authorization; no `bun test`, no live provider) |

This frame is recorded so the arithmetic references are reproducible. Source
facts do not depend on seed profitability; market-cycle examples are marked
where a seed would change the exact quote.

## Stage verdicts

| Stage | Verdict | Principal evidence |
|---|---|---|
| 1. Session opening | **Source-supported, not runtime-verified** | `open_negotiation` reaches `createNegotiationSession`; `publicNegotiationSessions` omits reservation fields; lease mark branch is now present (prior NEG-01 resolved) |
| 2. Counterquotes | **Source-supported with relationship-boundary defect** | `submitNegotiationOffer` and `counterQuoteForRound` are state-driven; reservation spread responds to standing in the wrong direction (NEG-05) |
| 3. Relationship | **Partially functional** | persisted standing is read at open and `relationshipScore` increments +2 after each countered round; reservation threshold moves inversely to standing and new-parcel leases use generic landlord standing (NEG-05, NEG-07) |
| 4. Acceptance | **Blocked** | crop sale is once-only under the session note, but bypasses the shared lot guard (NEG-04); negotiated lease uses an annual total as a per-acre rent (NEG-03) and loses skipped installments (NEG-06) |
| 5. Expiry | **Partially functional** | Night sweep and sale settlement enforce expiry; `settle_negotiated_lease` does not (NEG-02), and accepted-session deadlines are omitted from the deadline wall (NEG-08) |

## Finding register

| Id | Severity | Status |
|---|---|---|
| NEG-01 | — | **Resolved in current source** (lease negotiation opening is reachable) |
| NEG-02 | High | Open — accepted lease session can bind after expiry |
| NEG-03 | Critical | Open — negotiated lease rent unit mismatch and double scaling |
| NEG-04 | High | Open — negotiated sale bypasses shared lot settlement guard and grade settlement |
| NEG-05 | High | Open — relationship factor moves the hard reservation threshold in the wrong direction |
| NEG-06 | Medium | Open — negotiated lease bound after an installment day never collects it, while NAV treats it as paid |
| NEG-07 | Medium | Open — new-parcel lease negotiation resolves generic landlord standing instead of the named landlord |
| NEG-08 | Low | Open — accepted sessions have no named-deadline alert |
| NEG-09 | Low | Open — caller-supplied duplicate session id is accepted and can trip the invariant sweep |

## Evidence classes

- **source-verified:** every claim about current files, symbols, registrations,
  schemas, handlers, mutations, Night callers, scoring, and arithmetic below.
- **committed-artifact:** not used; no previous report or reference baseline was
  treated as current-state proof.
- **runtime-probed:** none.
- **historical:** prior finding ids (NEG-01/NEG-02) are retained only as labels;
  their current status was re-derived from source.

## Deliverables

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- [stage-1-session-opening.md](stage-1-session-opening.md)
- [stage-2-counterquotes.md](stage-2-counterquotes.md)
- [stage-3-relationship.md](stage-3-relationship.md)
- [stage-4-acceptance.md](stage-4-acceptance.md)
- [stage-5-expiry.md](stage-5-expiry.md)

## Audit guardrails

No files under `src/`, `tests/`, `catalogs`, configuration, or `lat.md/` were
modified. `prior/` and `probes/` were left untouched. No test suite, full check
chain, or live model provider was run.

