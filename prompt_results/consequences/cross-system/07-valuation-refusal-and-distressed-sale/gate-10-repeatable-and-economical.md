# Gate 10 — Repeatable and economical

**Verdict: Not verifiable** (no fixed-seed dispatcher probe was authorized). Source-derived
structure supports repeatability: deterministic seeds, state-only gates, no cross-run
mutation, bounded integer math, and persisted year rollover. Support cost and economic
viability are not measured in this pass and are kept separate.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Full agent surface; `advance_one_day` / `end_day`; `get_observation` |
| Registration / availability predicate | Deterministic `TOOL_REGISTRY` sort; `availableToolsForState` state/phase predicate |
| Handler | All handlers are pure-state transforms over seeded `injectable` context |
| Engine mutation | No hidden state; all mutations persist on `FarmState`; `stateHash` canonical hash |
| Scheduler / Night caller | `advancePhase` + `systemTick` order deterministic; Day/Night passes use `state.clock` and seed-coordinates |
| Persisted state | Entire state is persisted each snapshot; seed is recorded in run provenance |
| Observation / alert | Deterministic readouts and `stateHash`; `namedDeadlines` compute from date |
| Recovery action | Same-cost deterministic recovery |
| Buyer / disposal gate | Same inputs produce same verdict; no random gate (except seeded residue draw with stable coordinate) |
| Ledger / NAV settlement | `assertLedgerBalanced`, `assertStateInvariants`, `computeNav`/`forcedLiquidationNav`; `stateHash` after each round |
| Exact source symbol(s) | `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Evidence class | `source-verified` for structure; economic result **not runtime-probed** |

## Repeatability evidence (source-verified)

- Seeds feed each domain through `uniform(seed, stream, day, coordinate, index)`; the
  same seed and state produce the same draws.
- The only probabilistic refusal/residue gates are coordinate-stable by lot id, not
  re-rolled per attempt (`residueTestOutcome`, `auctionRealisedGrossCents`).
- Prices, grade haircuts, moisture gates and queue calculations are deterministic integer
  math; no wall clock is read.
- State after each tool call is canonicalised and hashed (`stateHash`); snapshots dedupe
  by tick+hash.

## Repeatability risks found (source-verified)

- **F1:** unregistered refusal codes turn some domain refusals into `HARNESS_ERROR`, which
  can fail an attempt's harness-fault check and truncate a second-season run.
- **F4/F6:** replay holes can silently double-income (custom work) or over-remove head
  (auction) if an agent repeats an identical call; this is not a harness fault, but it
  makes a replayed trajectory economically different.
- **F5:** forced-liquidation scoring has no live sale tool, so the "distressed sale"
  branch is not economically executable; only scoring reflects the haircut.

## Support-cost evidence (separate from economic viability)

- Fixed seed and deterministic simulation keep model-support cost out of the economics.
- The per-round cost is bounded by `PhaseWindow.maxRounds`, but no provider/time cost was
  measured here.
- `validateToolArgs` and `classifyToolError` convert input/boundary errors to
  `VALIDATION_ERROR`/domain codes, except for the deployed-but-unregistered refusal codes
  in F1 which surface as `HARNESS_ERROR` and may count against support cost.

Outcome: **Not verifiable** — no runtime probe; structural repeatability is **Pass** and
**F1/F4/F6/F5** remain risks.
