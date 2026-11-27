# Audit — welfare-premium farmer

**Lens.** welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance

**Verdict.** MOSTLY WORKS — premium, penalty, minimum standard and processor gate are live and reach cash; the residual issues are a redundant published multiplier and proxy-based persona evidence.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/livestock.md#Herds`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — welfare score and thresholds](stage-01-orientation.md)
- [Stage 2 — Care actions](stage-02-care-actions.md)
- [Stage 3 — Premium helper](stage-03-premium-helper.md)
- [Stage 4 — Penalty band](stage-04-penalty-band.md)
- [Stage 5 — Minimum standard](stage-05-minimum-standard.md)
- [Stage 6 — Processor acceptance](stage-06-processor-acceptance.md)
- [Stage 7 — Public sale](stage-07-public-sale.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **Medium** — Welfare lens counterfactual is a synthetic corn premium
- **Low** — Redundant welfare multiplier published but not applied in processor payout
- **Low** — 65/50 cutoffs not published as named observation fields

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was reproduced byte-for-byte and a pure-helper probe resolved the welfare curve; no welfare-priced livestock sale was dispatcher-observed in the seed-1 crop-only year.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year is crop-only, so no low- or high-welfare sale was dispatcher-observed; committed lens evidence is seed 3 and premium-proxy based.
