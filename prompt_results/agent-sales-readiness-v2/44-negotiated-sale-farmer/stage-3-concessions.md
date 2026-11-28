# Stage 3 — Concessions

**Works (source-verified).** `counterQuoteForRound(input)` (`src/farmbench/engine/negotiation.ts:256`) produces a geometric concession schedule from the reservation and opening quote; it has a live caller at `:445` inside the offer round. `submitNegotiationOffer` (`:366`) is the engine entry that appends a farmer offer and computes the counterparty's next counter-quote through that helper, so a round really uses the schedule rather than a flat reply. `lat.md/marketing-channels.md` documents negotiated sessions; `lat.md/events-markets.md` anchors the market context.

**Broken / missing.** No concession-stage defect. The suspected "geometric schedule never used" seam is **resolved** by the `:445` caller.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/agent-readiness.md`.
