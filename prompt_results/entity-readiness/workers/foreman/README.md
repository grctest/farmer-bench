# Foreman — individual-entity audit index

**Overall verdict: Partially functional.** Technical support: source-verified present; one review-authority mismatch. Economics: not established (no fixed-seed run).

## Persona / opening scenario

Persona: seed `farmbench-audit-049-foreman` (analysis only, not executed), ruleset `standard`, opening scenario = owner plus one hired/promoted foreman with hands beneath, horizon 365 days / M-A-E-N. The foreman is working capacity that arrives on time and disappears at day end.

## Evidence policy

All claims are **source-verified** by direct file read. No `bun test`, full check chain, public-dispatcher probe, live model provider, or fixed-seed 365-day run was executed. Prior audit folders are **historical** and were not used as evidence.

## Stage index

See the `stage-*` documents: each carries an evidence matrix, the full exposed/reachable/executed/effective/observable/settled/repeatable trace, source symbols and stage-specific findings.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| FOR-01 | Medium | failed critical review is owner-only despite autoVerify |
| FOR-02 | Low | allowlist enforced at tool layer, not scheduler |
| FOR-03 | Low | rollInjury is a private helper |

Full details with exact fixes and positive/negative regression scenarios are in `findings-and-fixes.md`; scope and evidence reconciliation are in `verification.md`.
