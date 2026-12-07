# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guard paths fail safely and support-cost
evidence is separate from economic viability.

- Refusals return typed codes (`NO_SUCH_LOT`, `LOT_NOT_REFUSED`, `LOT_NOT_CONTAMINATED`) rather
  than throwing (`food-safety.ts:676,680,753,757`).
- Deterministic integer cents and once-keys make repeated disposal a no-op.
- Terminal state exists via `bankruptcyReason` (`scoring.ts`).
- Second-season and 730-day runs were **not** re-probed.
- Support cost: no code changes were made in this audit.

Verdict: **not verifiable at runtime**; source design is repeatable. Technical repeatability is
separate from the economic cost of disposal.
