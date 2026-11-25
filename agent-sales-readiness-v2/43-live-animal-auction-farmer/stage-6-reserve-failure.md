# Stage 6 — Reserve failure

The persona must be able to run an auction below reserve and confirm the animal remains unsold with a real recorded loss. Both halves are missing in the current tree: the failure is unreachable, and the branch that would handle it mutates nothing.

## What works

- `auctionSale` implements the correct comparison — it returns `sold:false` when the winning bid is below `reserveCentsPerHead` (`src/farmbench/engine/livestock-processing.ts:309`; reserve test around `:154-187`). The engine primitive is not broken.
- `AUCTION_UNSOLD` is a recognised tool code and the handler returns it distinctly from `OK` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:387-393`).

## What is broken or missing for an AI agent

- Reserve is `round(base × 0.85)` (`registry-livestock-depth.ts:370-372`) while bids are `base × (1 + (draw−0.5)×spread)` with spread clamped to ≤0.16 (`:347-359`, `livestock-processing.ts:631-648`), i.e. `[0.92, 1.08]×base`. The below-reserve test is therefore always false. `bidders` defaults to three entries, so `NO_BIDS` is impossible too.
- Caller `reserveCentsPerHead` is in the ignored set (`:340-346,365-369`), so the agent cannot force a reserve failure from the public tool surface.
- The unsold branch returns `{ state, code:'AUCTION_UNSOLD', data: result }` (`:387-393`) — no ledger posting, notice, scheduled item, herd field, reputation change, receivable or loss. No code consumes `AUCTION_UNSOLD` beyond the result envelope, so even a state-engineered failure records nothing. [[lat.md/validity-evidence#Baselines]]

## How to fix

- Accept a bounded caller reserve (reject `reserve > base` with a domain `VALIDATION_ERROR`) or add a documented low-ball lane whose floor is below `0.85×base`; add a seed-1 integration test asserting `code:'AUCTION_UNSOLD'`.
- On unsold, post a balanced loss (debit `auction_loss` / credit `livestock_value`), recompute cash if cash is involved, persist `unsoldLossCents` on the herd or extended systems, emit a notice with an enabling tool, and assert it reaches `computeNav` (`src/farmbench/engine/scoring.ts#scoreFarmRun`).

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-depth.ts:340-346,347-359,370-393`; `src/farmbench/engine/livestock-processing.ts:25,154-187,309,631-648`; `src/farmbench/tools/tool-codes.ts`. [[lat.md/livestock#Dairy and processing]] [[lat.md/validity#Publication gates]]
- Probe availability: `--seed 1` blocked by EIO; v1 observed a 1,000,000,000¢ caller reserve still selling, but no probe was reproduced here — the unreachability is source-derived.
