# Farm owner (W-owner) — individual-entity audit index

**Overall verdict: Partially functional.** Technical support: source-verified present; two observation/settlement gaps. Economics: not established (no fixed-seed run).

## Persona / opening scenario

Persona: seed `farmbench-audit-049-owner` (analysis only, not executed), ruleset `standard`, opening scenario = owner-only farm with `W-owner` as the sole worker and zero cash wage bill, horizon 365 days / M-A-E-N. The owner is a daily working resource, not a household simulation.

## Evidence policy

All claims are **source-verified** by direct file read. No `bun test`, full check chain, public-dispatcher probe, live model provider, or fixed-seed 365-day run was executed. Prior audit folders are **historical** and were not used as evidence.

## Stage index

See the `stage-*` documents: each carries an evidence matrix, the full exposed/reachable/executed/effective/observable/settled/repeatable trace, source symbols and stage-specific findings.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| OWN-02 | Medium | terminal retired/deceased state absent from get_owner_status payload |
| OWN-03 | Medium | off-farm income has no source-verified ledger posting |
| OWN-01 | Low | prompt symbol OWNER_WORK_OUTCOME does not exist |

Full details with exact fixes and positive/negative regression scenarios are in `findings-and-fixes.md`; scope and evidence reconciliation are in `verification.md`.
