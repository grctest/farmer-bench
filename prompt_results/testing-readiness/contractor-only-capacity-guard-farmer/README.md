# Contractor-only capacity-guard farmer - testing-readiness record

Prompt: `prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md`.

## Scenario

- Fixed seed `1`; the perspective is an agent with zero owned machinery that must
  get planting, spraying and harvesting done through contractor booking, honour
  quotes and windows, cancel one booking to observe the penalty, and check
  whether standing changes available capacity.
- Evidence labels: **runtime-probed** (play CLI on the current tree, Bun 1.4.5),
  **source-verified** (`file:symbol`), **historical** (prior report as a lead only).
- No live model provider was used; no test suite or benchmark script was run.

## Documents

| Document | Covers |
|---|---|
| [quote-book-cancel.md](quote-book-cancel.md) | quotes, crew-day pool, booking, postings, cancellation penalty |
| [capacity-reputation-deadend.md](capacity-reputation-deadend.md) | scheduler capacity, reputation, work-order settlement, planting dead end |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | probes run, evidence table, limits |

## Overall verdict

**Partially guarded.** The contractor market itself is real and guarded: a
seeded per-service crew-day pool, a state-derived quote that a caller cannot
outbid, a locked booking with a published 25% cancellation term, a persisted
scheduled item settled at its due day, and a standing score that adjusts the
allocated share but never exceeds the physically free crew-days. Immediate
contractor till/harvest/spray/tiling do apply the same crop handlers as owned
work, and the persisted completed order now carries `machineId: null,
operatorId: null` (the prior sentinel-id invariant concern is resolved).

The premise of the prompt - that contractor crew-days form a usable alternate
capacity path - is not met in the scheduler: contractor crew-days never enter
`CapacityResources`, `get_action_capacity` does not show them, and the booked
planting path still needs an owned machine plus operator. A zero-machine farm
can get tillage, harvest, spray and tiling done immediately, but cannot plant.
`get_contractor_rate` is also unusable through the validated dispatcher because
its schema does not admit the `service` argument its handler requires.

## Technical vs economic result

- Technical: quote/booking/cancel/reputation are correct and once-priced; the
  scheduler substitution and planting path are the gaps.
- Economic: a full fixed-seed season was not run (too heavy for a bounded
  probe), so profitability is not claimed. The observed prices are real
  (spraying 900c/acre, tillage 2,590c/acre, planting 3,270c/acre) and the pool
  was finite (e.g. planting week 0 at 88.46% remaining).
