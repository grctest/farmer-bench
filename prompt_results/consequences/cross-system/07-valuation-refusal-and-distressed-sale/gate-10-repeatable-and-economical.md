# Gate 10 — Repeatable and economical

A second season reaches terminal state without harness faults; guard paths fail safely and
support-cost evidence is separate from economic viability.

- Refusals return domain codes (`DOMAIN_REJECTION_CODES`) rather than throwing harness errors.
- Deterministic integer settlement and stable keys make replay repeatable.
- Terminal state exists via `bankruptcyReason`/`terminalSettlementPayout` (`scoring.ts`).
- Second-season and 730-day runs were **not** re-probed.
- Support cost: no code changes were made in this audit.

Verdict: **not verifiable at runtime**; source design is repeatable. Technical repeatability is
separate from whether a distressed lot is economically worth holding.
