# Food bank audit (Milltown Food Bank)

Entity: `neighbour-foodbank` ("Milltown Food Bank", kind `food_bank`, 3.1 km south, standing 50)
and the non-cash donation outlet it provides.

## Overall verdict: Fully functional (technical), economic viability not verifiable

- Technical support: the `donate` outlet is reachable, owner-gated, bounded by a daily intake cap,
  replay-guarded, safety-gated, observable and persisted. A product donation posts **no cash and no
  receivable**; the standing it grants is neutralized in NAV. The only mismatch is the prompt's
  premise that the food bank is also an outlet of `trade_with_neighbour` - in current source it is
  not, and `donate` is the correct path.
- Economic viability: **Not verifiable from source alone.** A donation deliberately forgoes sale
  revenue; no fixed-seed run was executed.

## Documents

- [stage-01-identity-relations-standing.md](./stage-01-identity-relations-standing.md) - stages 1-3.
- [stage-02-intake-task-safety-settlement.md](./stage-02-intake-task-safety-settlement.md) - stages 4-7.
- [stage-03-duty-interaction-durability.md](./stage-03-duty-interaction-durability.md) - stages 9, 10, 13.
- [stage-04-behaviour-failure-economics.md](./stage-04-behaviour-failure-economics.md) - stages 8, 11, 12.
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Enhancement pass

- Verdict unchanged: Fully functional (technical) -> Fully functional (technical); economic
  viability still not verifiable from source.
- FB-L1 re-verified (`TRADE_COUNTERPARTY_KINDS` excludes `food_bank`; the donation allow-list
  includes it). FB-L2 corrected in mechanism (`ignoredArgs` is never computed on the `donate` path,
  not computed-and-dropped) with severity unchanged at Low.
- Counts: confirmed 1 · corrected 1 · invalidated 0 · new 0. Runtime not re-probed.
