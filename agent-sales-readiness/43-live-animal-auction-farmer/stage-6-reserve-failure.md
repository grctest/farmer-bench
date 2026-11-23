# Stage 6 — Reserve failure

This is the persona's decisive requirement: a below-reserve auction must leave the animal unsold and record a real loss. The code contains the shape of that outcome — `AuctionResult.reason: 'RESERVE_NOT_MET'`, an `AUCTION_UNSOLD` return branch and a registered result code — but it is unreachable through the public tool and writes nothing even if reached. No state field, ledger line, notice, receivable or reputation change records an unsold loss anywhere.

## What works

- The pure helper models the intended semantics correctly: an empty bid list returns `sold:false, reason:'NO_BIDS'`, and a top bid below reserve returns `sold:false, buyerId:null, gross/commission/shrink/net all 0, reason:'RESERVE_NOT_MET'` (`src/farmbench/engine/livestock-processing.ts#auctionSale:154-187`). Unit tests assert this (`tests/unit/engine/livestock-depth-e.test.ts:344-366`).
- The tool has an explicit branch for it: `if (!result.sold) return { state, code:'AUCTION_UNSOLD', data: result }` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:342-348`). The state reference is returned unchanged, so the animal is *preserved* — the "remains unsold" half of the requirement is honoured in shape.
- `AUCTION_UNSOLD` is a known canonical code (`src/farmbench/tools/tool-codes.ts:110`) and `toolStatusForCode` maps known non-harness codes to agent-visible `rejected` (`src/farmbench/tools/registry-types.ts:305-322`), so if the branch were reachable an agent would see a retryable refusal. [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- **The branch cannot execute (F-01).** Reserve is `round(base × 0.85)` (`registry-livestock-depth.ts:52,325-327`) and bids are `base × [0.92,1.08]` (`:316-334`, `livestock-processing.ts:392-405`), so `winning < reserve` (`livestock-processing.ts:172-175`) never holds. Bids are never empty, so `NO_BIDS` is unreachable too. The seed-1 probe with `reserveCentsPerHead:1e9` sold the animal anyway (Stage 5/7). No public tool argument can produce `AUCTION_UNSOLD`.
- **Even if reached, no loss is recorded (F-02).** The unsold branch returns the *original* `state` object (`registry-livestock-depth.ts:343-347`): no ledger posting, no `finance.cashCents` change, no debit to an expense/fines account, no notice, no scheduled item, no herd attribute, no community/counterparty standing change. A Grep for `AUCTION_UNSOLD|RESERVE_NOT_MET|NO_BIDS` across `src/` finds only the definition, the tool return and the result code — **no consumer** records a loss. There is no `unsoldLossCents`, `auctionLossCents` or equivalent field in the returned data beyond the zeroed `AuctionResult`.
- **No observation of failure.** `buildObservation` has no auction alert or unsold-loss view (`src/farmbench/engine/observe.ts:897,1954-1961`), so an agent that did hit the branch would see only a transient tool result, not a persistent state fact. [[lat.md/tools#Observations]]
- **No test covers the tool-level unsold path.** `tests/unit/runner/livestock-flows-e.test.ts:12-29` exercises only the sold arm through `invokeTool`; the reserve-failure assertions live in a pure-helper test (`livestock-depth-e.test.ts:359-365`) that cannot catch the wiring gap.

## How to fix

1. Make the branch reachable per Stage 5 (validate a caller reserve against `base`, or provide a documented low-ball bid lane), then add a seeded integration test through `invokeTool` asserting `code:'AUCTION_UNSOLD'`, unchanged herd head, and a new ledger line.
2. On unsold, post a real loss: debit an expense/valuation account (e.g. `auction_loss` or `livestock_related`) and credit `livestock_value` for the documented unsold-loss amount (or at minimum the difference between `auctionBookValueCentsPerHead` and the unrealised bid), recompute `finance.cashCents` where applicable, and persist an `unsoldLossCents`/`auctionAttempt` record on the herd or `extendedSystems`.
3. Emit a notice and an `enablingTool` (e.g. re-list, lower reserve, `manage_markets action=weight` to finish to target weight) from `buildObservation` so the agent can plan a recovery; assert the loss reaches NAV via `computeNav` (`scoring.ts:420-460`) in the test. [[lat.md/validity-evidence#Baselines]]

## Evidence

Source-verified: `src/farmbench/engine/livestock-processing.ts:120,154-187`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:342-348` plus Grep result showing no other `AUCTION_UNSOLD`/`RESERVE_NOT_MET` consumer in `src/`; `src/farmbench/tools/tool-codes.ts:110`; `src/farmbench/tools/registry-types.ts:305-322`; `src/farmbench/engine/observe.ts:897,1954-1961`; `tests/unit/engine/livestock-depth-e.test.ts:344-366`; `tests/unit/runner/livestock-flows-e.test.ts:12-29`. Probe (seed 1, real): forced reserve 1e9 still returned `sold:true` — the unsold branch was never entered.
