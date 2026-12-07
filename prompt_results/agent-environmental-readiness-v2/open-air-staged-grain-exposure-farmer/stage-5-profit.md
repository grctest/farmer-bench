# Stage 5 - Profit

Does a fixed-seed rain night show a real bushel loss versus a covered and promptly binned counterfactual?

**Verdict: Not verifiable.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | The staged loss is exposed; a covered arm is not. |
| Reachable | Partial | Prompt binned arm is reachable through `store_grain`; covered arm has no tool. |
| Executed | No | Runtime not re-probed under the audit brief. |
| Effective | Not verifiable | No covered counterfactual exists, and no rain input reaches the loss. |
| Observable/recoverable | Partial | Loss is observable after Night; cover cannot be applied. |
| Settled/durable | Yes | The loss settles. |
| Repeatable/economical | Partial | Deterministic seed path exists, but the comparison is incomplete. |

## Per-stage trace

- **Tool/schema:** `store_grain` is the only relevant staging mutation; there is no `cover` / `uncover` action.
- **Registration/availability:** see Stage 2. `store_grain` is `M/A/E` and needs an installed bushel structure.
- **Handler:** `grainNightShrinkLoss` for the loss; `storageToolEntries` for the storage move.
- **Engine mutation:** open-air loss is `quantity * (1 - 0.999) * prep * 1.5 * 1.4` per Night for staged grain (`src/farmbench/engine/drying.ts:333-344`). Weather is not an input to `GrainNightShrinkInput` (`src/farmbench/engine/drying.ts:296-302`), so a rain night and a dry night produce the identical staged loss.
- **Scheduler/Night caller:** market-system Night pass.
- **Persisted state/invariants:** no rain-wetness, cover or staging-control state is persisted.
- **Observation/alert:** realized storage loss is observable after the fact; no pre-Night rain/cover alert for staged lots.
- **Ledger/NAV:** the uncovered arm posts a real loss; the covered arm cannot be constructed.
- **Source symbols:** `GrainNightShrinkInput`; `OPEN_AIR_UNCOVERED_MULTIPLIER`; `OPEN_AIR_VERMIN_MULTIPLIER`; `storageToolEntries`.
- **Evidence class:** source-verified for the missing inputs; runtime claim **not re-probed**.

## What works

A fixed-seed season can produce a real staged loss, and promptly binning a lot is possible. A dry-vs-covered comparison is not possible because covering is not an action.

## What is broken or missing

The profit test in the prompt cannot be completed as specified. The covered counterfactual is unreachable (`ENV72-H1`), and rain does not change staged exposure (`ENV72-M2`). The wet-bin comparison is distorted by the one-hour pricing (`ENV72-M1`) and the staged branch (`ENV72-H2`). A runtime P&L delta would need an authorized dispatcher probe, which this audit did not run.
