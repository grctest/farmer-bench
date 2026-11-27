# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed 365-day year produce observable evidence that every deadline arrives in time?

**Source-verified + runtime-probed.** The `--seed 1` day sweep is direct evidence of horizon behaviour: the 60-day named RMA cutoff enters the slice on day 284 with `daysUntil: 60` and is still visible at day 344 (`daysUntil: 0`) — early enough to act. Lease rent and insurance sales-closing appear at day 1. So the core foresight guarantee holds.

**Counter-evidence.** From day 284 onward the same RMA deadline appears twice with different `kind` strings and identical `daysUntil`, which a count-based or id-keyed agent consumer would misinterpret as two distinct obligations; and from day 1 the unfiltered copy reports a 343-day-out deadline as if it were near-term.

**Limits.** No full 365-day `farmbench run --seed 1` was executed (bun unavailable); no claim is made about settlement of contracts/leases through a dispatcher transcript. Probe evidence is limited to direct `buildObservation` with a swept clock day.

**Verdict:** foresight PASS; slice correctness FAIL. Findings F1–F4.
