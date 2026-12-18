# Live animal auction — agent-readiness audit (re-run)

Lens: **sealed bids, reserve, commission, shrink and yardage; reserve failure must record a real unsold loss.**
Persona: an AI agent playing a full 365-day season through the public tool surface, running an
auction-linked livestock farm on a fixed seed (`--seed 1`), no live model provider.

**Verdict: NOT READY.**

The *sold* path is real: `manage_livestock action=auction` is routed, the winning bid is settled through
`auctionSale` → `cullSettlementCents`, commission + shrink + yardage + transport reduce the net, head and
book value are removed, and a balanced ledger posting lands in cash and NAV. But the *reserve-failure*
half of the lens does not exist in the running game: the reserve is 85% of the very price the bid ladder
is centred on, while the ladder can never fall more than 8% below that centre, so a reserve-met outcome
is mathematically forced. The `AUCTION_UNSOLD` branch that would handle a pass-in records **no loss**
(no yardage, no commission, no shrink, no standing, no notice) and returns the pre-gate state. On top of
that, the auction action is not advertised anywhere on the AI tool surface, the reserve is neither
agent-settable nor disclosed, and the one read-only auction quote an agent can reach is a schema-stub
that prices a default dairy cow and points at `cull_livestock`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | No auction action, bid band or reserve guidance in observation or the livestock guide; `get_auction_quote` is a schema-stub. |
| 2 | Tool | [02-tool.md](02-tool.md) | `manage_livestock action=auction` is dispatched and settles, but is advertised nowhere; `MANAGE_LIVESTOCK_ACTIONS` omits it and has no caller. |
| 3 | Bids | [03-bids.md](03-bids.md) | The ring uses `auctionBidsForState`; `auctionBidsFromPrice` only feeds an unreachable quote branch with fixed draws; the ladder is never returned. |
| 4 | Sale | [04-sale.md](04-sale.md) | Winner + commission + shrink + yardage + transport settle to cash and NAV once; standing, procedure history and welfare-violation records are skipped. |
| 5 | Constants | [05-constants.md](05-constants.md) | `AUCTION_BASE_COMMISSION_BPS` and friends are consumed; `AUCTION_RESERVE_FRACTION` is a private tool-layer local whose value makes reserve failure impossible. |
| 6 | Reserve failure | [06-reserve-failure.md](06-reserve-failure.md) | Unreachable by construction; if reached, `AUCTION_UNSOLD` records no unsold loss and discards gate state. |
| 7 | Probe | [07-probe.md](07-probe.md) | Seed 1: sold at 538c, cash +353, book −800, NAV −447, reputation unchanged; caller reserve 999,999c ignored; 8/8 seeds sold. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash and NAV are real on a sale; buyer standing never moves; no automated path exercises the auction action over a year. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and exact fixes.

## Evidence labels

- **runtime-probed** = executed in this checkout on 2026-12-18 with `bun -e` scripts driving
  `createRun({seed:'1'})` + `createSession` + `invokeTool` (or the pure engine helper). No test suite,
  golden test or benchmark run was executed; the operator forbids it for compute reasons.
- **source-verified** = read directly in this checkout (file/symbol cited).
- **doc-cited** = stated in the named `lat.md` page.

Probe environment: default `realism_v1` run, seed `1`, opening farm with layer herd `H-001`
(60 head, 48,000c book value), morning of day 1, cash 10,000,000c.
