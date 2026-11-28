# Stage 4 — Offers

**Works (source-verified).** `submitNegotiationOffer` (`src/farmbench/engine/negotiation.ts:366`) mutates the session (appends the farmer offer, computes the counterparty response, advances the round) and is exposed through `make_negotiation_offer` at `src/farmbench/tools/registry/advanced-systems.ts:486`. The tool description at `:449` states that the fair-price base is fixed at session open and a caller `fairPriceCents` is ignored and reported in `ignoredArgs` (`:511`). Session state persists in `state.negotiation.sessions` and is re-read by settlement (`advanced-systems.ts:544-546`).

**Broken / missing.** No offer-stage defect; the dispatcher tool and engine mutation are wired.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/state-model.md`, `lat.md/tool-plumbing.md`.
