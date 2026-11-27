# Stage 4 — Offers

`submitNegotiationOffer` must mutate session state through the dispatcher. It does, with real `ACCEPTED`/`COUNTERED`/`REFUSED`/`EXPIRED` outcomes persisted on the session.

## What works

- Definition: `src/farmbench/engine/negotiation.ts:256-360`. It validates the offer price (`:260-266`), refuses closed/expired sessions (`:267-275`), refuses rounds beyond `maxRounds` (`:276-282`), and accepts an offer at/below (or at/above for farmer-buys) the hidden reservation (`:311-324`).
- Each round appends `by:'farmer'` and `by:'counterparty'` offers to `session.offers` (`:301-310,345-359`); a final-round non-accepting offer flips status to `refused` (`:325-334`).
- The dispatcher exposes this through `make_negotiation_offer` (`src/farmbench/tools/registry/advanced-systems.ts:355`), which reads the persisted fair price/reservation and reports caller `fairPriceCents` overrides as ignored (`:382-425`). [[lat.md/tools#Dispatcher sessions]]
- Sessions persist on `state.negotiation.sessions`, with expiry swept through `expireNegotiationSessions` (`negotiation.ts:396-403`).

## What is broken or missing for an AI agent

- The accepted price is the farmer's own last offer (stage 5); the rounds the agent studies are informational only.
- An accepted offer can be made on round 1 at any price at/below the hidden reservation, so the multi-round convergence the persona expects is optional, not required.
- The tool description (`advanced-systems.ts:360`) explains that caller fair price is ignored, but does not explain the acceptance rule (`priceCents <= reservation` for output sessions), leaving an agent to discover the walk-away condition by trial.

## How to fix

- Once stage 5 is decided, document the acceptance rule in the tool description and expose `agreedPriceSource` in the session projection.

## Evidence

- `src/farmbench/engine/negotiation.ts:256-360,396-403`; `src/farmbench/tools/registry/advanced-systems.ts:355-425`; `src/farmbench/runner/dispatcher.ts#invokeTool`. [[lat.md/enterprise-economics#Options and negotiation]]
- Probe availability: `--seed 1` blocked by EIO; offer persistence is source-verified.
