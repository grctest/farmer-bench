# Gate 10 — Repeatable and economical

A second season reaches a terminal state without harness faults; support-cost evidence is separate from economic viability. Evidence class: **source-verified** plus **committed-artifact**; no runtime.

| Claim | Evidence |
|---|---|
| Horizon fixed, terminal outcomes reachable | 365-day calendar; `bankruptcyReason`; `scoreFarmRun` |
| Multi-year supported | `runDispatcherNoopYears`, scripted `--years` |
| Guard paths fail safely | Repair tool returns typed codes (`UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`) instead of throwing; `completeRepairJob` returns `NOT_READY`/`ALREADY_CONTAINED` |
| Bounded integer settlement | wear ≤ 5 points/pass; hazard ≤ 0.6; debt cap 53 weeks; repair quote integer cents |
| Support cost separate from viability | repair/upkeep postings are expenses; the score keeps NAV bases and profit; the committed scripted reference year is unprofitable on seeds 1–3 (README, committed-artifact) |

## Economic caveat

The repair-price degeneracy (F09-01) and the flat-fee full service (F09-02) make the maintenance loop economically generous exactly when the machine is most degraded. That does not cause a harness fault, but it weakens the "repair vs replace" economics this prompt audits.

## Verdict

Gate 10 passes for terminal/repeatability; economic integrity is qualified by F09-01/F09-02.
