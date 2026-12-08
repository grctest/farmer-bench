# Specialist-consultant second-opinion farmer - FarmBench audit

Narrow strategy: routinely buy specialist consultations, resolve conflicting second opinions, and route decisions through contract-review and union-advice gates.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behavior was **not re-probed**.

## Overall verdict: Partially functional

(original verdict -> enhanced verdict: Partially functional -> Partially functional)

Technical result: booking, fee posting, delayed bounded replies, freshness, contract-review and union-payroll gates are live. Economic result: the two-reply reconciliation path is unreachable from the public surface, and the contract gate is global rather than scoped to the contract being sold.

Enhancement pass: 3 confirmed, 0 corrected, 0 invalidated, 0 new. The verdict is unchanged.

## Documents

- [stage-1-booking.md](stage-1-booking.md)
- [stage-2-reply.md](stage-2-reply.md)
- [stage-3-second-opinion.md](stage-3-second-opinion.md)
- [stage-4-sale-gate.md](stage-4-sale-gate.md)
- [stage-5-payroll-gate.md](stage-5-payroll-gate.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 - High 0 - Medium 2 - Low 1.
