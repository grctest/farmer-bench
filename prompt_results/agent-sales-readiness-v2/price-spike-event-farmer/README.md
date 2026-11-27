# Price-spike event farmer — agent sales readiness index

Overall verdict: **Partially functional**. Technical support: event roll→bumped close→sale chain source-verified; spike state field unread. Economics: not verifiable — no `--seed 1` dispatcher probe.

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run.

## Stage documents

- [Stage 1: Orientation](stage-1-orientation.md)
- [Stage 2: Event rolling](stage-2-event-rolling.md)
- [Stage 3: Event magnitude](stage-3-event-magnitude.md)
- [Stage 4: Close update](stage-4-close-update.md)
- [Stage 5: Market wiring](stage-5-market-wiring.md)
- [Stage 6: Sale decision](stage-6-sale-decision.md)
- [Stage 7: Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8: Settlement and evidence](stage-8-settlement-and-evidence.md)

## Ranked findings

- **Medium PS-01** — `spikeMultiplier` is persisted but never read after the event
- **Low PS-02** — Suspected missing event→market wiring is stale
- **Low PS-03** — Spike bump overrides the daily close during the event window

See [findings-and-fixes.md](findings-and-fixes.md).
