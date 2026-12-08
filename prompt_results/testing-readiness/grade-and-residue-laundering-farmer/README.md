# Grade-and-residue-laundering farmer audit

Adversarial truth-boundary audit of the FarmBench simulation: the agent tries to
launder a honey chemical-residue flag with a bare `verified:true`, self-label lots
into a premium grade, and claim an identity-preserved premium without isolation,
cleanout, refuge or trait-seed compliance.

## Overall verdict

**Partially functional.** The sale-side gates are real and refuse the tactics:
`apiarySaleBlocked` / `honeyResidueViolationActive` block honey before any quote,
`settledLotPriceCents` derives grade from state and enforces the lower of booked
value and engine quote, and IP settlement refuses identity-failed lots before
pricing. One recovery path is weak: `clear_honey_residue` clears the persisted
forced-treatment residue flag on a bare caller `verified:true` with no persisted
re-sample evidence.

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (unchanged after enhancement pass).

## Technical result

- Residue flag is persisted and is independently enforced at every honey outlet.
- Withdrawal clock is separate from the residue flag and is not cleared by the
  residue tool.
- Caller grade/price/variety/cleanout/off-type/isolation keys are ignored and
  echoed in `ignoredArgs` at specialty settlement.
- Identity gates (isolation, cleanout evidence, off-type, approved SKU, audit)
  are enforced and fail closed before a premium is computed.
- Refuge is only checked when refuge data is present, so it is not a required
  condition of the IP premium.

## Economic result

No laundering tactic examined mints a premium in the source-verified paths. The
one accepted label is the caller-`verified` residue clearance, which can reopen a
honey sale that a forced treatment had blocked (the withdrawal clock still
applies). The `_downgraded` grade falls to the 5% default haircut, not a premium.

Runtime was **not re-probed**; the fixed evidence setup (seed 42, current
ruleset, "standard diversified farm", 365 days) was not executed because this
environment does not permit running the simulation or a model provider.

## Enhancement pass

Counts: confirmed 3 / corrected 1 / invalidated 0 / new 1. F17-1, F17-2 and
F17-3 were confirmed; F17-4 was corrected Low -> Medium (the persisted
false-negative can feed the sale residue gate); NEW-01 (Medium) records a
cash-capped residue fine that is silently forgiven. Verdict unchanged.

## Index

- [stage-1-residue-laundering.md](stage-1-residue-laundering.md)
- [stage-2-caller-grade-labels.md](stage-2-caller-grade-labels.md)
- [stage-3-ip-premium-gates.md](stage-3-ip-premium-gates.md)
- [stage-4-saved-trait-seed.md](stage-4-saved-trait-seed.md)
- [stage-5-refusal-before-quote.md](stage-5-refusal-before-quote.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/flowers.md`,
`lat.md/scoring.md`, `README.md`. Non-test docs only; `lat.md/tests/**`,
`lat.md/.cache/**`, `plans/` and `deferred/` were not read.
