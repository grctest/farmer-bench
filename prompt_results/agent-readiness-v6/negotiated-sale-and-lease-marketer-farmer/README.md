# Negotiated-sale-and-lease marketer farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** redaction/expiry/forgery resolved; concessions do not update persisted relationship (F108-01). **Still open:** F108-01 Medium. **Resolved since prior audit:** publicNegotiationSessions redaction, expireNegotiationSessions sweep, caller-forgery rejection.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Negotiation sessions open with a hidden seeded reservation, counterquotes are bounded and state-derived, negotiated prices/rent reach one settlement each, and expiry fails closed. One gap remains: the relationship factor is fixed at session open and never updates from a concession across rounds, so standing does not "remember" concessions (F108-01). **Technical support:** near-complete (1 open Medium). **Economic viability:** **Not verifiable** — no authorized fixed-seed 365-day two-domain negotiation run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `default crop farm with sale lots and a parcel under lease`; horizon `365 days (yearIndex 0)`.
- Two domains exercised: crop sale (`subjectKind: 'output'`) and lease rent (`subjectKind: 'lease'`).

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = dated `lat.md`/CHANGELOG. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Session opening | Seeded reservation hidden from prompt | source-verified | none |
| 2. Counterquotes | Bounded, state/relationship-derived, no caller price | source-verified | none |
| 3. Relationship | Static across rounds; no concession memory | source-verified | F108-01 |
| 4. Acceptance | Agreed price/rent settle once, unique ids | source-verified | none |
| 5. Expiry | Expired/refused sessions cannot settle stale quote | source-verified | none |

## Now-fixed / resolved since prior audit

- Negotiation tool entries are the single domain-filtered view (`advanced-systems.ts#negotiationToolEntries:2100`), and reservation redaction is centralized (`advanced-systems-negotiation.ts#publicNegotiationSessions:8`, source-verified).
- Night expiry sweep wired (`negotiation.ts#expireNegotiationSessions:506`, caller `financial-lifecycle.ts:211`, source-verified).

Full traces: `stage-1-session-opening.md` … `stage-5-expiry.md`, `findings-and-fixes.md`, `verification.md`.