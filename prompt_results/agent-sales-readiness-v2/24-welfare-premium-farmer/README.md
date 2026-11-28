# Audit pack — 24-welfare-premium-farmer

Re-run of the 24 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

Design docs consulted for intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**MOSTLY WORKS** — Premium, penalty, minimum standard and processor gate are live and reach cash. Residual issues: proxy lens evidence, a computed-but-unapplied acceptance multiplier, and the 65/50 cutoffs not being published as named observation fields.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | Medium | OPEN | Welfare lens counterfactual is a synthetic corn premium | 8 |
| F-02 | Low | OPEN | Computed `deliveryAcceptance.priceMultiplier` is not applied in processor payout | 6 |
| F-03 | Low | OPEN | 65/50 cutoffs not published as named observation fields | 1 |
| F-04 | Info (works) | WORKS | Premium, penalty, floor and processor gate verified | 3,4,5,6,7 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Care actions](stage-02-care-actions.md)
- [Premium helper](stage-03-premium-helper.md)
- [Penalty band](stage-04-penalty-band.md)
- [Minimum standard](stage-05-minimum-standard.md)
- [Processor acceptance](stage-06-processor-acceptance.md)
- [Public sale](stage-07-public-sale.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
