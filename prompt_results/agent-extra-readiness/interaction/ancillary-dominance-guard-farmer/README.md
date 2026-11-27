# Ancillary-dominance guard farmer — readiness audit index

Scope: one narrow systems lens — **ancillary income cannot dominate a season, yet capped calls still post real cash without triggering a three-strike lockout.**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run** (`bun` unavailable), so no `--seed 1` dispatch response is claimed.

## Stage documents

1. [Orientation](01-orientation.md) — cap headroom and strike visibility.
2. [Offer enumeration](02-offer-enumeration.md) — invoking offers repeatedly via public tools.
3. [Dominance guard](03-dominance-guard.md) — `ancillaryDominanceGuard` live boundary.
4. [Cap computation](04-cap-computation.md) — `phaseAncillaryCapCents` consistency.
5. [Capped settlement](05-capped-settlement.md) — `cappedAncillaryIncomeCents` and ledger posting.
6. [Rejection vs cap](06-rejection-vs-cap.md) — strike classification.
7. [Three-strike lockout](07-three-strike-lockout.md) — dispatcher failure counting.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.

## Verdict

**Core mechanic works.** All three named helpers are live, capped calls return `OK` and post real cash, and a cap is never classified as a rejection — so the suspected three-strike lockout seam is absent. The gaps are observability: the agent cannot see cap headroom (the `customHire.capCents` field actually reports booked income), and a fully capped call returns `OK` with zero recorded income.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 Medium (misleading/missing cap headroom), F2 Medium (zero-income capped call returns `OK`), F3 Low (dominance guard is just the fixed cap).

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/finance-night.md`, `lat.md/error-model.md`.
