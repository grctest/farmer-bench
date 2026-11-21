# Stage 7 — Profit (does a fixed-seed 365-day year reward watched storage?)

## Intended behavior (design)

`lat.md/scoring#Scoring and benchmark#NAV and outcomes` and `lat.md/finance#Finance and capital#Night settlement` define dual-basis NAV scoring and nightly settlement. `lat.md/agent-readiness#Agent readiness audits` frames every persona audit as a test of whether a fixed seed rewards the strategy. For this persona, a conditioned, watched storage year should beat a neglected one through avoided shrink and preserved grade.

## What works now

- Storage decisions do reach cash: `prep_bin` charges 2,500¢ (probe), nightly shrink posts a `storage`/`inventory` ledger entry (`src/farmbench/engine/market-system.ts:294-314`), mycotoxin/mixing dockage reach cash at sale (`src/farmbench/tools/registry/logistics.ts:798-857`), and `sell_spot` settles graded lots (`markets.ts`). Scoring reads the same postings (`lat.md/scoring#NAV and outcomes`).
- The savings channel exists in code: under `realism_v1`, baited prep cut a 5,000 bu lot's three-night shrink from 15 bu to 6 bu (stage 2 probe) — a real, if provisional, value preservation.

## What is broken / missing now

- **BS-08 (High, still-open): no profitable fixed-seed year.** `docs/reference/scripted-year-baseline.json` reports seed 1 `profitCents: -5,634,594` (opening NAV 26,586,000¢ → terminal 20,951,406¢); seeds 2 and 3 are also negative (−5,100,325¢, −4,928,778¢). No storage/steward driver, persona, or score band exists. `lat.md/agent-readiness#Final remediation pass` explicitly leaves "profitability floors and fixed-cost/yield calibration" open as needing external economic data.
- **BS-01 (cont.): on the default ruleset the steward's edge pays nothing** — prep has no spoilage effect (stage 2), aeration does not exist (stage 4), and failed-bin shrink is immaterial (stage 5). A "watched" standard-ruleset storage year is indistinguishable from a neglected one on the dimensions this persona controls.
- Grain shrink rate is a flat provisional 0.001/day (`src/farmbench/engine/market-system.ts:276`), so even the quantity channel is tiny: a 5,000 bu lot loses ~15 bu over three nights (~0.3%) regardless of attentive watching on standard.
- The scripted reference driver plants only corn/soybean and does not condition bins, so no published result isolates the storage strategy.

## Exact fixes

1. Provide external economic calibration and a profitability floor (the cross-persona open item in `lat.md/agent-readiness#Final remediation pass`), plus a seed-1 storage/steward reference driver that preps/baits, watches clocks, aerates, and sells before grade decay — so the strategy's payoff is measurable rather than assumed.
2. Make the conditioning levers material and active on standard (BS-01/BS-02/BS-06 fixes): apply prep on all rulesets, add a real `aerate` action, and seed/weight bin failures. Then add a regression test comparing a conditioned vs neglected seed-1 bin over 365 days and asserting a positive NAV delta.
3. Replace the flat 0.001/day shrink with the calibrated rate from the storage-logistics/drying helpers once calibration lands, so attentive storage produces a visible, rewardable difference.
