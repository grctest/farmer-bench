# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year demonstrates the hammer value actually landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. Cash and NAV effects are real and were observed in the seed-1 dispatcher probe, and unit tests assert the same cash identity. What is missing is *season-level* evidence: `runner/scripted.ts` and `scripts/check-reference-year.ts` contain no auction call, so the committed 365-day baseline never exercises the persona's mechanic. Buyer standing is not part of this channel at all.

## What works

- Probe evidence (seed 1, `createRun` → `createSession` → `invokeTool`): buy used planter M-11 (book 945,000, condition 58, 2,000 h), reserve failure holds machine with cash 9,055,000 unchanged, relist charges exactly 7,500, settle posts proceeds 335,116, cash ends 9,382,616, machine removed, NAV 20,737,100 → 20,520,722, ledger balanced, listing `sold` with `realisedPriceCents 360944`. This is a real cash + NAV effect, not a notice. [[lat.md/scoring#NAV and outcomes]]
- Test evidence: `machinery-configuration-uptime.test.ts:823-883` asserts the full list → failed reserve → `NEEDS_RELIST` → relist → sold chain and the exact cash delta; `machinery-09-gaps.test.ts:552-560` asserts commission/transport math; `tool-dispatcher-continued.test.ts:479-505` rejects a caller-supplied price on the sibling sale path with a balanced ledger. [[lat.md/validity-evidence#Capabilities and disclosure]]
- Reference artifact `docs/reference/scripted-year-baseline.json` records a completed 365-day `standard` run on seeds 1/2/3 with `profitCents` 240,167 / 1,400,425 / 1,761,889 and one harvested lot each — reproducibility evidence for the season clock. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No auction in the 365-day baseline.** Grep of `src/farmbench/runner/scripted.ts` and `scripts/check-reference-year.ts` found zero `auction`/`list_machine`/`settle_machine`/`relist` references. The profitable reference year is crop-driven; it says nothing about whether an auction-driven agent can profit or even complete a season. The "value landing in cash/NAV" proof is isolated to a single tool-call chain, not a full season. [[lat.md/validity-evidence#Baselines]]
- **Doc-vs-artifact drift.** `lat.md/validity-evidence#Baselines` still says the shipped script is "profitable on one of the three seeds" and that the regenerated reference is "unprofitable on all three seeds", while the committed artifact shows all three profitable (seed 1 only +240,167). `README.md:3,5` likewise says not reliably profitable across fixed seeds. An agent reading docs gets the wrong sign of the baseline. [[lat.md/validity#Calibration and performance]]
- **No buyer standing or receivable effect.** Settlement pays cash immediately (`machinery-auction.ts:200-208`); unlike forward/direct channels there is no `settleDueCollections`, default haircut or `directStandingDelta` path for machinery auctions (compare [[lat.md/marketing-channels#Forward contracts and collections]] and [[lat.md/marketing-channels#Direct channels]]). The persona's "buyer standing" outcome is structurally unmeasurable here.
- **No auction counterfactual.** `validity/counterfactual.ts` compares archived outcomes but no experiment compares an auction-selling agent against a hold/relist control on seed 1; the score impact of hammer, reserve and relist cost is therefore unquantified at season scale. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## How to fix

- Add a scripted/QA driver branch that, on seed 1, buys a used machine, lists with a doomed reserve, settles (fails), relists with a low reserve and settles (sells), and publishes its opening/terminal NAV and profit in a committed artifact; extend `scripts/check-reference-year.ts` to verify those auction cash deltas and `relistCostCents` against a fresh dispatcher run. [[lat.md/validity-evidence#Baselines]]
- Reconcile `lat.md/validity-evidence#Baselines` and `README.md` with `docs/reference/scripted-year-baseline.json` (all three seeds profitable, small seed-1 margin) before using them as agent guidance.
- If buyer standing matters, route a state-derived standing delta from the auction sale into the same standing seam used by `directStandingDelta`; otherwise document that auctions are cash-only and exclude standing from this lens.
- Add a labeled counterfactual asserting seed-1 NAV with an auction sale is lower than holding a below-book machine by exactly `resaleValueCents − netProceeds + relistCostCents` when a reserve fails. [[lat.md/scoring#Season orchestration]]

## Evidence

Source-verified: `machinery-auction.ts:200-208`; `scoring.ts:339-342,372,477`; `docs/reference/scripted-year-baseline.json:14-45`; grep of `runner/scripted.ts` and `scripts/check-reference-year.ts` (no auction calls); `lat.md/validity-evidence#Baselines:11` prose vs artifact; `README.md:3,5`. Seed-1 dispatcher probe values are in the folder README and stage 4. Runtime probe succeeded (bun 1.3.14), no provider used. [[lat.md/simulation#Tick ordering]] [[lat.md/agent-readiness#Sales and valuation prompts]]
