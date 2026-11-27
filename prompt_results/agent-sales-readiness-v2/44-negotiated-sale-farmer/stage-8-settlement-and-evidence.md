# Stage 8 — Settlement and evidence

The final question is whether negotiated agreed-price value lands in cash, NAV or buyer standing over a season. Per-sale effects are real, but there is no committed season artifact and no grade/receivables channel for this tool.

## What works

- Settlement posts cash and consumes the lot (`src/farmbench/tools/registry/advanced-systems.ts:520-531`), records buyer reputation (`:532-536`) and marks the session settled (`:537-548`). NAV folds cash and inventory (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- Expiry is swept into `state.negotiation.sessions` through `expireNegotiationSessions` (`src/farmbench/engine/negotiation.ts:396-403`), so stale sessions cannot be settled.
- Four phases × 365 days run 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- `docs/reference/scripted-year-baseline.json:1-45` (seed 1 −470,673c; seeds 2/3 +883,993 / +1,511,275c) and its 12 mechanics (`:48-330`) contain no negotiation scenario; `src/farmbench/runner/scripted.ts:1013-1216` never opens a negotiation. No published band shows agreed-price cash, NAV or buyer score over a season. [[lat.md/validity-evidence#Baselines]]
- Because the agreed price is the farmer's offer (stage 5), even a season counterfactual would not demonstrate an engine-derived price without that fix.
- Settlement supports cash only (stage 7), so no receivable/grade path can be evidenced.

## How to fix

- Add a `negotiated_sale` mechanic scenario/driver that plants/harvests a graded lot, opens, offers, accepts and settles, publishing cash/NAV/buyer-score bands for seeds 1–3 and verifying them in `scripts/check-reference-year.ts`.
- Add a seed-1 counterfactual for in-band settlement vs out-of-band rejection. [[lat.md/validity#Publication gates]]

## Evidence

- `src/farmbench/tools/registry/advanced-systems.ts:520-565`; `src/farmbench/engine/negotiation.ts:396-403`; `docs/reference/scripted-year-baseline.json:1-45,48-330`; `src/farmbench/runner/scripted.ts:1013-1216`. [[lat.md/validity-evidence#Baselines]]
- Probe availability: `--seed 1` blocked by EIO; season claims rest on the committed artifact.
