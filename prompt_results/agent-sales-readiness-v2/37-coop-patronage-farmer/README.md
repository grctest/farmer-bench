# Co-op patronage farmer - agent readiness audit (re-run)

Lens: **half cash / half equity patronage with a NAV haircut, capital calls and a failure
write-down**, audited end-to-end through the public tool surface over a 365-day season.

Persona: an AI agent playing one fixed-seed (`--seed 1`) season as a member-owner of Prairie
Growers Co-op. It joins the co-op, delivers grain, collects a patronage distribution, pays a
capital call and survives a co-op failure, checking cash, equity and NAV at each step. It signs no
private forwards and manages no livestock. No live model provider was invoked.

**Verdict: PARTIALLY READY.** The core value loop is real: all nine co-op tools are registered and
invokable, delivery splits patronage exactly half cash / half equity, co-op equity enters NAV at
the published 15% haircut, a capital call removes real cash and adds real equity, and a co-op
failure really zeroes both the `coop_equity` ledger asset and its NAV bucket. But the documented
day-365 patronage settlement is unreachable (delivery already marks every bushel patronized), the
co-op delivery-booking seam double-counts capacity and can block the delivery it was booked for,
and the failed / departed membership state is not enforced anywhere - the farm keeps delivering,
earning patronage and settling new capital calls after a failure or departure.

No test suite, golden test or full scored 365-day season was run. Every conclusion is either
source-verified (file/symbol plus its live-caller chain) or comes from a one-day fixed-seed
dispatcher probe; the probes are reproduced in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reads exist for membership, equity and haircut; no read exposes remaining patronage due, and three observation hints point at the wrong tool. |
| 2 | Split | [02-split.md](02-split.md) | `patronageSplitCents` / `PATRONAGE_CASH_PCT` are live in both the delivery and Night paths; a 100-bu delivery paid 250c cash + 250c equity. |
| 3 | NAV haircut | [03-nav-haircut.md](03-nav-haircut.md) | `coopEquityValueCents` is the NAV pricer (15%); the haircut table's `coop: 1` is a second, contradicting authority labelled `par`. |
| 4 | Night posting | [04-night-posting.md](04-night-posting.md) | `patronageNight` is wired into the Night composer, but its paying branch can never see volume because delivery marks bushels patronized. |
| 5 | Capital calls | [05-capital-calls.md](05-capital-calls.md) | Calls settle real cash into equity, but the documented one-call-per-year rule is not enforced - three calls were paid in one year. |
| 6 | Failure | [06-failure.md](06-failure.md) | The write-down is real and reaches NAV; `failedYearIndex` is never read and the failed co-op still accepts deliveries and calls. |
| 7 | Tools | [07-tools.md](07-tools.md) | 9/9 tools registered and reachable (7 finance, 1 community, 1 observe); delivery has no dry-run and the channel readout names the wrong tool. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash, equity, NAV and standing all move on real posts; the year-end distribution and unpaid-check exposure never land. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list with exact fixes.

## Evidence labels

- **source-verified** - read in this checkout: file/symbol plus its live-caller chain.
- **runtime-probed** - executed here on this checkout with the public dispatcher on seed `1`
  (no provider, no test suite). Scripts and observed output are in
  [08-settlement-and-evidence.md](08-settlement-and-evidence.md).
- **doc-published** - stated by the named `lat.md` page or `README.md`.
- **committed-artifact** - a committed file under `docs/` or `scripts/data/` (none relied on here).

Probes that needed a grain lot or a delivery booking staged those inputs into the session state
(exactly as the project's own unit fixtures do); each such probe is labelled *staged-input*.
