# Stage 1: Orientation

Do observation and reputation reads expose the counterparty profile while hiding the reservation price?

## Design intent

lat.md/tool-domains#Negotiation session redaction and lat.md/community-welfare#Counterparty reputation: reservation is hidden, reputation is visible.

## Source-verified evidence

- `get_negotiation_status` (`src/farmbench/tools/registry/advanced-systems.ts:140`) returns redacted sessions; `src/farmbench/tools/registry/advanced-systems-negotiation.ts:30` returns `negotiationAgreedPriceCents(session)` but no reservation field, and `lat.md/tool-domains.md:69-79` documents session redaction.
- Reputation/terms are observable through counterparty reads (`src/farmbench/engine/observe-views.ts:1027`, `:1192`, `:1266` with enablingTool get_market_standing).
- The reservation is only computed internally (`src/farmbench/engine/negotiation.ts:181-217`) and never written to the agent-visible session data; it is not exposed in observation.

## Verdict

WORKS — profile/reputation visible, reservation hidden.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
