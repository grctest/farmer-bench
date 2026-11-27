# Cash-bid weight-advice farmer — agent sales readiness index

Overall verdict: **Partially functional**. Technical support: sale/executor live source-verified; bid and weight advice advisory-only. Economics: not verifiable — no `--seed 1` dispatcher probe.

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run.

## Stage documents

- [Stage 1: Orientation](stage-1-orientation.md)
- [Stage 2: Bid generation](stage-2-bid-generation.md)
- [Stage 3: Weight-class advice](stage-3-weight-class-advice.md)
- [Stage 4: Signal interpretation](stage-4-signal-interpretation.md)
- [Stage 5: Manage-markets route](stage-5-manage-markets-route.md)
- [Stage 6: Intent versus settlement](stage-6-intent-versus-settlement.md)
- [Stage 7: Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8: Settlement and evidence](stage-8-settlement-and-evidence.md)

## Ranked findings

- **High CB-01** — Cash-bid and weight-class advice have no live sale consumer
- **Low CB-02** — Stale suspicion: `place_limit_order` has no executor
- **Low CB-03** — Bid seed falls back to the literal `'farmbench'` outside dispatcher context

See [findings-and-fixes.md](findings-and-fixes.md).
