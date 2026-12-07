# Stage 5 - Profit

Does the decayed grade settle at a lower price through every outlet, with a fixed-seed clamp counterfactual?

**Verdict: Not verifiable.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Sale outlets and holding actions are available. |
| Reachable | Yes | Both clamp arms are expressible through `hold_produce`/`store_root_crop`. |
| Executed | No | Runtime not re-probed under the audit brief. |
| Effective | Partial | Source shows the lower lot value/grade is what spot pricing reads. |
| Observable/recoverable | Yes | Grade and value are published; holding conditions can be changed. |
| Settled/durable | Yes | Lot value and grade persist. |
| Repeatable/economical | Partial | Deterministic seed path exists; no paired evidence was generated. |

## Per-stage trace

- **Tool/schema:** `hold_produce`, `store_root_crop`, sale tools (`sell_spot`, direct/specialty channels).
- **Registration/availability:** storage actions `M/A/E`; sale tools per their own phases.
- **Handler:** Night quality pass plus the shared sale quote path.
- **Engine mutation:** decay lowers `lot.valueCents` and can lower `lot.grade`; spot pricing calls `effectiveGradeForLot` and `settledLotPriceCents` (`src/farmbench/engine/markets.ts:763-794`).
- **Scheduler/Night caller:** Night agronomy pass.
- **Persisted state/invariants:** `storageQuality.storageLossPct`, `chillingPct`, `grade` and `valueCents`.
- **Observation/alert:** storage and sale observations show the degraded lot.
- **Ledger/NAV:** the lower value reaches NAV; no decay ledger posting (see `ENV74-M2`).
- **Source symbols:** `spotQuoteForLot`; `settledLotPriceCents`; `effectiveGradeForLot`.
- **Evidence class:** source-verified for the pricing read; runtime claim **not re-probed**.

## What works

The pricing path reads the same decayed lot state that the Night pass writes, so a worse grade/value is not hidden from settlement. A fixed-seed clamp counterfactual is expressible.

## What is broken or missing

No paired clamp-vs-warm run exists in the committed evidence, and this audit did not run one. The claim that a premium grade survives a cool clamp and fails a warm one is therefore source-plausible but unmeasured. The observation gap (`ENV74-M1`) makes it harder for an agent to plan the comparison without an action call.
