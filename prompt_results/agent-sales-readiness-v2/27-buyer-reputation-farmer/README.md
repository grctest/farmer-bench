# Audit pack — 27-buyer-reputation-farmer

Re-run of the 27 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Counterparty scores move effective price and terms; defaults blacklist buyers.

Design docs consulted for intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**MOSTLY WORKS** — Score-to-price, score-to-terms, default recording and blacklist enforcement are live across sale tools. Evidence is proxy-based, the prompt's named gate helper is narrower than implied, and the terms multiplier is not published in observation.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | Medium | OPEN | Lens counterfactual uses neighbour standing, not counterparty reputation | 8 |
| F-02 | Low | OPEN (prompt citation) | `buyerChannelGate` is the honey band gate, not the blacklist gate | 7 |
| F-03 | Low | OPEN | Terms multiplier not published in observation | 1 |
| F-04 | Info (works) | WORKS | Reputation price, default, blacklist and contract gates verified | 2,3,4,5,6,7 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Reputation state](stage-02-reputation-state.md)
- [Price effect](stage-03-price-effect.md)
- [Terms effect](stage-04-terms-effect.md)
- [Default recording](stage-05-default-recording.md)
- [Contract settlement](stage-06-contract-settlement.md)
- [Blacklist](stage-07-blacklist.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
