# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year to show the direct premium net of labour actually landing in cash / NAV / buyer standing, or to find it cosmetic. **The mechanics are real — premium, labour and standing all settle genuine state — but there is no fixed-seed evidence that direct sales drive the published result.** The committed profitable year is produced by `sell_spot`, the fixed-seed probe aborted before scoring, and no direct-channel driver or counterfactual exists. So the net-of-labour direct edge is source-verified but not artifact- or probe-verified.

## What works

- Settlement chain is fully wired: `sell_direct` → `settledLotPriceCents` (engine quote floor, `src/farmbench/engine/market-sale-paths.ts:170-183`) → `sellSpotLot` (`src/farmbench/engine/markets.ts:376-465`) which debits `cash`/`receivables` and reduces inventory → `postLedgerEntry` labour debit → `finance.cashCents` rebuilt from the ledger (`market-channels.ts:549-587`). NAV follows cash through the finance/NAV pipeline; [[lat.md/events-markets#Markets and prices]] states speciality/direct channels price differentiated sales through the same ledger.
- Standing persists into `marketSalePaths.counterpartyStanding[channelId]` (`:599-610`, `:466-471`) and is echoed in results (`:622-623`); capacity usage and day/year stamps persist (`:599-604`). These are real state mutations, not notices.
- The committed artifact `docs/reference/scripted-year-baseline.json:14-44` records a completed 365-day year on seeds 1/2/3 with profit 435,967 / 1,521,078 / 1,860,325 cents, all `profitable: true`, one harvested crop lot each. [[lat.md/validity-evidence#Baselines]] This counters the generic "every seed loses ~$50k" claim in [[lat.md/agent-readiness]] for this snapshot: the current tree's reference year is profitable (though the prose at `lat.md/validity-evidence.md:11` still says only one of three seeds clears profit).
- Four-phase/365-day clock (1460 ticks) and invariants gate the run (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`). [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **The published profit is from spot grain, not direct sales.** Both deterministic drivers sell via `sell_spot` (`src/farmbench/runner/scripted.ts:604`; `src/farmbench/runner/lifecycle-drivers.ts:1295`); neither calls `sell_direct`. There is no `direct_channel` scenario/driver, so the standing-scaled premium net of labour has never been shown to move the reference NAV. The profitable artifact cannot be attributed to this persona's edge.
- **No counterfactual.** Because standing is hardcoded `+2` (see [stage 5](stage-5-standing.md)) and labour is a fixed catalog charge, there is no seeded comparison of a direct-heavy farm vs a spot-only farm to prove the premium net of labour is additive to NAV. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **The fixed-seed probe failed.** `farmbench run --driver scripted_farm_year --seed 1` printed `{"message":"run started","tool":"scripted_farm_year"}` then `Canonical JSON does not allow values of type undefined` and exited 1 under both `./node_modules/.bin/bun` and `/workspace/.tools/bun`, producing no score. A direct `rng.ts` import succeeded (79 streams) with the alternate binary, so the abort is downstream in scripted-run/snapshot canonicalisation. No result was fabricated. [[lat.md/validity-evidence#Baselines]]
- The agent cannot self-audit net-of-labour margin from the result because crop-branch `revenueCents` excludes labour (see [stage 4](stage-4-labour.md)), so even a successful direct sale would be misread by a naive agent.

## How to fix

- Add a `direct_channel_farmer` driver/scenario that plants a saleable lot, applies `local_csa`, calls `sell_direct` repeatedly (including an over-capacity attempt and a caller-price attempt), and publishes its score band and cash/revenueCents reconciliation in `docs/reference/`.
- Add a seeded counterfactual asserting NAV(direct farm) − NAV(spot farm) equals the sum of standing-scaled premiums minus labour across direct sales, and that a caller `priceCents` cannot inflate it. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- Diagnose and fix the `Canonical JSON does not allow values of type undefined` abort in the scripted run so `--seed 1` produces a reproducible score again; re-run the probe and replace this Info finding with a real observed result.

## Evidence

Source-verified caller chain: `market-channels.ts:518-559,561-610`; `market-sale-paths.ts:170-183`; `markets.ts:376-465`; `scripted.ts:604`; `lifecycle-drivers.ts:1295`; `docs/reference/scripted-year-baseline.json:14-44`; `lat.md/validity-evidence.md:11`. Probe (real outcome): both bun binaries aborted with `Canonical JSON does not allow values of type undefined`, exit 1, no score; `rng.ts` import OK. See folder README.
