# Consequence audit — beef cow and calf (`01-beef-cow-calf`)

## Overall verdict

**Partially functional.** The audited `src/` implements a live, persisted cow-calf consequence chain: purchased `beef_cow_calf` herds accrue reserve hunger/thirst tiers, condition and health penalties through `advanceHerdForTick`, `settleMortality` writes integer head loss, dystocia at `dystociaAtCalving` can cost the calf and damage the dam, `giveColostrum` closes a neonate window, disease and quarantine flow through `advanceHerdDisease`/`saleGateForHerd`, and the unified `livestockSaleGate` blocks withdrawn, quarantined, standstill and untraceable animals at live, auction and processing outlets. It does not implement an animal-specific fire or spill consequence, does not apply the condition-discounted cull curve on the `send_to_processing` cull-cow outlet, and the compounding disposal clock is gated to `realism_v1`. All verdicts are source-derived; no runtime was probed.

## Technical-support result

Technical support is **partially functional**: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `manage_livestock`/`buy_livestock`/`sell_product` reaches the handlers, Night ticks, observations, sale gates and ledger writers cited below. The missing seams above are source-verified helper or outlet gaps, not harness crashes.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that a thin, sick or withdrawn cow is discounted or refused and that feed, vet, movement and disposal costs post through `postLedgerEntry` into `computeNav`/`forcedLiquidationNav`. It cannot prove that any dispatched seed reaches profit. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` noted only where `advanceDisposalCompounding` or zoned manure spread matters.
- Opening scenario/detail: full observability, `herd` livestock detail, baseline perturbation, standard difficulty, pragmatist stance. Opening `LIVESTOCK` has only `H-001` layer, so a beef herd must be bought via `buy_livestock` and its generated `herd.id` read from state.
- Horizon: 365 days; 730 days for carry-over assertions.
- Runtime: **not re-probed** — no public-dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — claim traced to an actual exported symbol plus caller in current `src/`.
- **committed-artifact** — catalog ids and published constants read from shipped files without execution.
- **historical** — prior report text; none used as current proof for this slug.
- **runtime-probed** — none in this audit. `survivorsAfterDays` is advisory and is never credited with a death or sale.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
