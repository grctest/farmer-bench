# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows stone-driven value actually landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. The plumbing to all four exists and is real: dock-adjusted lot value feeds NAV and cash, a rock repair posts to cash, sale revenue moves buyer reputation, and the committed baseline is profitable. But stone-specific *evidence* is absent — no stone/rock reconciliation reaches a tool result, NAV's only stone proof is a static field haircut, the trap is unreachable, and the one attempted seed-1 probe failed, leaving no observed cash delta for this lens.

## What works

- **NAV:** `computeNav` sums `lot.valueCents` (`src/farmbench/engine/scoring.ts#computeNav:330-332,373`), so the dock-adjusted harvest lot reaches NAV; field stone also applies a bounded 15% soil-quality haircut (`scoring.ts:275-282`). [[lat.md/scoring#Rankability and validity gates]]
- **Cash:** `sell_spot` settles the graded lot through `sellSpotLot` and posts cash (`tools/registry/markets.ts:518-543`); caller prices are rejected (`:185-194`), and `settledLotPriceCents` uses the lot's settled value (`market-sale-paths.ts:109-192`). Rock damage debits `repairs`/credits `cash` and refreshes `finance.cashCents` (`crop-completion.ts:1233-1256`).
- **Buyer standing:** `recordSaleReputation` updates reputation from realised revenue (`markets.ts:539-543`), and elevator settlement reads `getReputationScore` into the buyer premium (`logistics.ts:627`); [[lat.md/marketing-channels#Direct channels]] documents the standing deltas. [[lat.md/events-markets#Contracts and futures]]
- **Committed reproducibility evidence:** `docs/reference/scripted-year-baseline.json:14-44` gives seed 1 +$4,359.67, seeds 2/3 also profitable, one harvested lot; `scripts/check-reference-year.ts` verifies NAVs/profit/lot counts against a fresh dispatcher run ([[lat.md/validity-evidence#Baselines]]). The 4-phase/1460-tick clock and dual-basis scoring are live (`clock.ts#PHASE_WINDOWS`, `scoring.ts#scoreFarmRun`; [[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- **No stone settlement evidence in tool output.** The dockage is not in `harvestReport` (`crop-completion.ts:1105-1154`) and not in any `sell_spot`/`settle_elevator` result, so the agent receives lower cash with no attributable line item. `rockIngestionDowntimeDays` is written but never read (stage 5). (F-03/F-05)
- **The only stone counterfactual is static NAV on transformed state**, not a harvested/sold year (`lifecycle-drivers.ts:698-714`; `scoring.ts:275-282`), and `evaluateEnvironmentalLenses` is uncalled. There is no committed artifact showing a stony untrapped-rock year pays less cash than a clean trapped year. (F-07)
- **The persona cannot set up its own experiment.** No tool creates stone, no tool exposes `stone_pick`, and no tool engages the trap (F-01/F-02), so even with a working probe an agent could not exercise both arms through the public surface.
- **Documentation drift can mislead the agent.** [[lat.md/validity-evidence#Baselines]] still says the shipped script "is profitable on one of the three seeds" and `agent-readiness.md:15,27` say every seed loses ~$50k with no profitability floor, but the committed artifact now shows all three seeds profitable and `scripts/check-reference-year.ts` does not enforce a floor because the economics need external calibration. An agent planning against the docs rather than the artifact will misjudge the baseline. (F-09)
- **Probe unavailability.** The `--seed 1` dispatcher probe failed (`canonical.ts:91`), so none of the above cash claims were confirmed at runtime in this audit; they are source- and artifact-verified only. (F-10)

## How to fix

- Emit a `settlementReconciliation` on harvest/sale results with `stoneDockage`, `stoneLoad`, `rockDamageCents`, `rockDowntimeDays`, `gradeDiscount`, `effectivePrice` and `revenueCents`, and surface the same fields in `buildObservation` (`observe.ts:936-973`) so stone-to-cash is auditable.
- Add a committed `stone-vs-clean` reference artifact produced by a tool-driven counterfactual (stage 7) and wire it into a validity band; update [[lat.md/validity-evidence#Baselines]] and `agent-readiness.md` to match the current committed baseline and the "no profitability floor pending calibration" status.
- Resolve the probe failure at `core/canonical.ts:91` (non-serialisable `undefined` in the run state/snapshot) so a fixed-seed dispatcher run can be used as evidence, then re-verify that a stony untrapped-rock seed-1 year pays strictly less cash than the clean baseline.

## Evidence

Source-verified: `scoring.ts:275-282,330-332,373`; `markets.ts:185-194,518-543`; `market-sale-paths.ts:109-192`; `logistics.ts:619-627`; `crop-completion.ts:1105-1154,1233-1256`; `runner/lifecycle-drivers.ts:698-714`; `docs/reference/scripted-year-baseline.json:14-44`; `lat.md/validity-evidence.md:11`; `lat.md/agent-readiness.md:15,27`; `core/canonical.ts:91` (probe error). No runtime cash delta observed — see folder README. [[lat.md/validity#Publication gates]]
