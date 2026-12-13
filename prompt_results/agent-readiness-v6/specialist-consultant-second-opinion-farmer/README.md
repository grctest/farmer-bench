# Specialist-consultant second-opinion farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: routinely buy specialist
consultations, resolve conflicting second opinions, and route decisions through
contract-review and union-advice gates. Runtime behavior was **not re-probed**
(no dispatcher probe, no live model provider, no test suite) per the batch rules;
every claim below is **source-verified** unless explicitly labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-111` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Opening scenario: standard opening farm (`buildStartingState`)
- Horizon: 365 days / four phases per day
- Livestock detail: not applicable (no run executed)

Because no run was executed, this audit makes no profitability claim for the
strategy. It establishes only what current source exposes, reaches and settles.

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-booking.md](01-booking.md) | Booking | Partially functional |
| [02-reply.md](02-reply.md) | Reply | Fully functional (advisory) |
| [03-second-opinion.md](03-second-opinion.md) | Second opinion | Partially functional |
| [04-sale-gate.md](04-sale-gate.md) | Sale gate | Partially functional |
| [05-payroll-gate.md](05-payroll-gate.md) | Payroll gate | Partially functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | F111-01, F111-04 (Medium); F111-02, F111-03, F111-05 (Low) |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Overall verdict

**Partially functional.** The consultation loop is real and live: booking
charges a state-priced fee, Night resolves a bounded confidence-scored reply,
and the sale/payroll gates are wired into live handlers. Two seams remain
narrow: second-opinion reconciliation is limited to two specialist/topic pairs
and falls back to a free bulletin source, and the contract-review gate is not
enforced on every sale outlet.

## Prior-report handling

The prompt's "Current implementation notes" preserve F111-01 (open) and
F111-02 (alias visibility). Both were re-derived from current source first;
F111-02 is now largely resolved (alias is in `exportToolSchemas`) while
F111-01 is narrowed but still open. No finding was copied without re-checking.
