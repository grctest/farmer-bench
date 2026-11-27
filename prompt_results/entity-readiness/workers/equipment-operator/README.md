# Equipment operator (operator) — individual-entity audit index

**Overall verdict: Partially functional.** Technical support: source-verified present; misleading cert description and overtime inconsistency. Economics: not established (no fixed-seed run).

## Persona / opening scenario

Persona: seed `farmbench-audit-049-operator` (analysis only, not executed), ruleset `standard`, opening scenario = owner plus hired operators as default capacity, horizon 365 days / M-A-E-N. Operator is working capacity only; no off-duty simulation.

## Evidence policy

All claims are **source-verified** by direct file read. No `bun test`, full check chain, public-dispatcher probe, live model provider, or fixed-seed 365-day run was executed. Prior audit folders are **historical** and were not used as evidence.

## Stage index

See the `stage-*` documents: each carries an evidence matrix, the full exposed/reachable/executed/effective/observable/settled/repeatable trace, source symbols and stage-specific findings.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| OPE-02 | High | hire_worker advertises declarations that the handler rejects |
| OPE-03 | Medium | 1.5x overtime not applied on assign_task path |
| OPE-01 | Low | prompt wage band 1500-3200 stale; source machinery 1800-3200 |

Full details with exact fixes and positive/negative regression scenarios are in `findings-and-fixes.md`; scope and evidence reconciliation are in `verification.md`.
