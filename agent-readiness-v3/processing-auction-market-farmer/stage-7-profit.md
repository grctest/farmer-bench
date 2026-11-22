# Stage 7 — Profit

**Question:** Does a fixed-seed 365-day year reward outlet discipline and punish wrong-routing through net cash, or is outlet choice cosmetic?

## Intended behavior (lat.md)

`lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` says `scoreFarmRun` scores opening against terminal on a dual basis and `computeNav`/`forcedLiquidationNav` derive farm value. `lat.md/scoring.md#Scoring and benchmark#Rankability and validity gates` says only clean completed/bankrupt outcomes rank. `lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy` ties unpaid obligations into NAV and the bankruptcy gate. `lat.md/architecture.md#Architecture#Run lifecycle` and root `README.md` state the published 365-day reference result is evidence, not a profitability claim. `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` requires settled values to reach cash so strategy can be scored.

## What works now

- **Outlet choice is not cosmetic at the margin.** With caller parameters left at defaults, the same starter layer herd realized 317c/head on the auction versus 155c/head through `send_to_processing` in the seed-1 probe. Routing, welfare and transport multipliers all change realized cash, and `settleDueProcessing` collects receivables into cash on their due day (stage 6). The machinery needed for a profit signal exists.
- **Scoring reads the same ledger the outlets post to.** Processor/auction `livestock_sales` credits, receivables, cash debits and the Night finance passes all feed `computeNav`/`scoreFarmRun` through the shared ledger (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`, `src/farmbench/engine/scoring.ts#scoreFarmRun`). There is no separate shadow score that ignores outlet sales.
- **A published fixed-seed baseline exists.** `docs/reference/scripted-year-baseline.json` records seed 1 at -5,634,594 cents, `profitable: false` (seeds 2/3 similarly negative at -5,100,325c and -4,928,778c), so the claim can be audited rather than guessed.

## What is broken or missing now

- **PA-10 (Medium, still-open): no strategy is profitable, so outlet discipline cannot be rewarded.** The reference seed-1 year loses ~$56,346; the brief's current-state context confirms profitability floors and fixed-cost/yield calibration remain open by design/external data. A cull-and-meat agent that routes perfectly still ends in the red, and `README.md` line 3 explicitly says the shipped scripted driver is "not reliably profitable across fixed seeds". This is the same unresolved item carried across all prior v2/v3 audits.
- **PA-2 makes the measured "profit" fake.** Because auction fees/spread are caller-controlled (stage 3), the only way an agent can currently turn a large positive cash delta is to mint it through exploit parameters rather than route well. Any profit claim from the current auction path is invalid until PA-2 is fixed; the baseline's negative result is therefore the honest counterfactual.
- **PA-1 blocks the natural acquisition step for this persona.** Buying adult market-ready stock — the obvious way to assemble culls/meat animals — crashes the next phase boundary, so the only viable opening is the pre-seeded starter layer herd. A strategy that cannot acquire its raw material cannot be fairly rewarded or punished.
- **PA-4/PA-6 deprive the agent of timing information.** Without a valid weight-class signal for layers/broilers or an observation-level quote/fee view, "best-price routing" degenerates to trial-and-error tool calls; a poor agent and a careful agent receive the same guidance.
- **Fixed overheads swamp outlet margins.** The probe showed ~12,347c/day of operating burn with no enterprise revenue; the 749,238c of processor receivables from a few head is a one-off. Without calibrated fixed costs and sale volumes, the 365-day scoring cannot isolate outlet skill from background burn.

## Exact fixes

- PA-10 — Supply external economic data / make a product decision on fixed-cost and yield calibration (as the brief directs); do not invent arbitrary constants. Add a published `outlet_only` reference driver that buys, routes through the better outlet, and reports an isolated net so a profitability floor can be measured once calibration lands. Cite `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` and root `README.md`.
- PA-2/PA-1 — Fix the cash mint and the adult-purchase crash (stages 1 and 3) before treating any positive net cash from this persona as a genuine reward.
- Add a scoring regression that compares two seeds of identical herds where one routes every animal to the higher-net outlet and the other to the lower, asserting the disciplined run has strictly higher terminal NAV — independent of the overall profitability floor.
