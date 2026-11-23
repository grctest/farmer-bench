# Stage 6 — NAV aggregation

The central suspicion — that `collectRawSums` prices machinery from stale purchase cost so repairs never enter NAV — is **false**. The machinery bucket sums live `resaleValueCents`, which the repair path mutates; purchases and wear both flow through the same basis. What is true is that the value gain is offset by the repair cash cost (stage 5), and that forced-liquidation applies a 0.75 machinery haircut, so the realised score delta is smaller than the holding-mark delta.

## What works

- `collectRawSums(state, pricers)` (`src/farmbench/engine/scoring.ts:326-329`) is private but live: its only caller is `navCore` (`:468-474`), which feeds `computeNav` (`:476-482`) and `forcedLiquidationBreakdown` (`:633-639`), and therefore `scoreFarmRun` (`:596-631`). [[lat.md/scoring#NAV and outcomes]]
- The machinery bucket is `state.machinery.machines.reduce((total, machine) => total + machine.resaleValueCents, 0)` (`scoring.ts:339-342`) — current condition-scaled resale, not `purchaseCostCents`. Repairs (`machinery.ts:216-230`) and wear (`machinery.ts:145-170`) both write that field, so condition changes **do** reach the score.
- `assembleNav` applies one haircut per bucket with single rounding (`scoring.ts:400-461`); machinery is 1.0 on the holding basis (`RAW_HAIRCUTS`, `:518-533`) and 0.75 on forced liquidation (`FORCED_LIQUIDATION_HAIRCUTS`, `:497-512`). `navCore` then sums buckets and subtracts debt/obligations into `total` (`:420-438`).
- `scoreFarmRun` always returns both bases and picks forced for bankrupt/other outcomes (`:602-630`), and `terminalSettlementPayout` uses the forced machinery bucket as `equipment` recovery (`scoring.ts:920-976`, especially `:937-956`). [[lat.md/scoring#NAV and outcomes]] [[lat.md/finance#Obligations, tax, and bankruptcy]]

## What is broken or missing for an AI agent

- **Repair gain is real but neutralised by cost** (stage 5): `resaleValueCents` rises by `B×gain/100` while cash falls by the same amount on the dealer path, so `profitCents = terminal.total − opening.total` (`scoring.ts:621`) sees no net improvement. A high-hours used machine's `fullConditionValueCents` basis is not re-marked upward by repair (`machinery.ts:226` spreads the unchanged field), so there is no compounding.
- **Age/hours do not feed the NAV machinery bucket at all.** `collectRawSums` never calls `machineAgeYears` or `auctionRealisedGrossCents`; an old high-hour machine and a new one of identical `resaleValueCents` contribute identically. Age only appears at auction settlement (`machinery.ts:957-960`), an inconsistent basis between a held and a sold machine.
- Forced liquidation writes machinery down by 25% (`scoring.ts:499`) while `sell_machine` nets a flat 0.75 plus commission/transport (`registry/machinery.ts:499-504`), so the same asset can be marked differently under the two paths; no reconciliation test ties them. [[lat.md/validity#Calibration and performance]]
- No NAV bucket publishes the machinery sub-components (`NavBreakdown.machinery` at `scoring.ts:36` is a single number), so an agent cannot attribute a score change to a repair versus a purchase; `computeDetailedNav` (`:1067-1078`) exposes zone/lot/head lines only.

## How to fix

- Keep `resaleValueCents` as the bucket input (it is correct), but add a `machineryLines` audit slice to `NavBreakdown`/`computeDetailedNav` with per-machine `resale`, `fullCondition`, `engineHours`, `condition` and `ageYears` so repair effects are observable in scoring evidence.
- Decide and document one authoritative mark: either apply the same hours/age factors in `collectRawSums` for held machines, or state that held machines are marked at basis × condition and only auctions price age — and add a reconciliation test between forced-liquidation machinery and `sell_machine` net proceeds on `--seed 1`.
- Add a counterfactual in `scripts/check-reference-year.ts` / [[lat.md/validity-evidence#Baselines]] asserting that repairing a used machine changes the machinery bucket by the predicted amount and that NAV reconciles via `assertNavBreakdownReconciles` (`scoring.ts:700-710`).

## Evidence

Source-verified: `scoring.ts:326-342,400-474,497-533,596-631,700-710,920-976,1067-1078`; `machinery.ts:145-170,216-230,957-960`; `registry/machinery.ts:499-504`. The one seed-1 probe was the noop dispatcher loop (1460 steps, `navCents` 19,359,296) and did not exercise a repair or machine sale. [[lat.md/scoring#NAV and outcomes]]
