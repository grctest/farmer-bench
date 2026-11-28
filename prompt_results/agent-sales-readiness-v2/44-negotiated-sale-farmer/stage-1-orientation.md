# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_negotiation_status` is dispatcher-reachable and at seed 1 returned `{"sessions":[],"contractFeeBands":[...]}` with no reservation field. `publicNegotiationSessions` (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-42`) maps a session to counterparty, subject, status, dates, max rounds, relationship score/factor, offers (farmer offers plus only the latest counterparty round) and `agreedPriceCents` — never the hidden reservation. This redaction was recently strengthened with the latest-counterparty-round selection (`:15-19,36-39`).

`get_reputation` / `get_market_standing` expose the counterparty profile and market context used to anchor the reservation (`lat.md/community-welfare.md#Counterparty reputation`, `lat.md/events-markets.md`).

**Broken / missing.** No orientation defect. The hidden price is genuinely hidden from the public status read (source-verified and runtime-probed on an empty session set).

**Fix.** None.

Grounding: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/events-markets.md`, `lat.md/tool-domains.md#Negotiation session redaction`.
