# Audit — buyer-reputation farmer

**Lens.** counterparty scores move effective price and terms, defaults blacklist buyers

**Verdict.** MOSTLY WORKS — score-to-price, score-to-terms, default recording and blacklist enforcement are live across sale tools; evidence is proxy-based and the prompt's named gate helper is narrower than implied.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md#Forward contracts and collections`, `lat.md/compliance-trade.md`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — scores, terms and blacklist status](stage-01-orientation.md)
- [Stage 2 — Reputation state](stage-02-reputation-state.md)
- [Stage 3 — Price effect](stage-03-price-effect.md)
- [Stage 4 — Terms effect](stage-04-terms-effect.md)
- [Stage 5 — Default recording](stage-05-default-recording.md)
- [Stage 6 — Contract settlement](stage-06-contract-settlement.md)
- [Stage 7 — Blacklist](stage-07-blacklist.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **Medium** — Lens counterfactual uses neighbour standing, not counterparty reputation
- **Low** — buyerChannelGate is the honey band gate, not the blacklist gate
- **Low** — Terms multiplier not published in observation

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was reproduced byte-for-byte and pure-helper probes resolved reputation multipliers; no blacklist or default event was dispatcher-observed in the seed-1 crop-only year.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year is crop-only, so no default/blacklist sale rejection was dispatched; committed lens evidence is seed 3 and neighbour-standing proxy.
