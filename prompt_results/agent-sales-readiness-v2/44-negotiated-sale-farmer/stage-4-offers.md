# Stage 4: Offers

Does `submitNegotiationOffer` mutate session state through the dispatcher?

## Design intent

lat.md/marketing-channels: offer rounds persist in a negotiation session.

## Source-verified evidence

- `submitNegotiationOffer` (`negotiation.ts:366-471`) persists farmer and counter offers into `session.offers`, sets acceptance/status, and returns the updated session.
- Public tool `make_negotiation_offer` (`advanced-systems.ts:444-446`, call at `:486`) exposes it with action `offer`; `open_negotiation` (`:305`) creates sessions and `get_negotiation_status` (`:140`) reads them.
- Provider keys for `make_negotiation_offer`/`open_negotiation`/`get_negotiation_status` exist in `src/farmbench/tools/input-schema-fallbacks.json`; `sessionId` and `quantity` are in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:678-834`).

## Verdict

WORKS — offers are exposed and persisted through the dispatcher.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
