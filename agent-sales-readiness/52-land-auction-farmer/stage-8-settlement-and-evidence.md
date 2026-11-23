# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed year shows auction value actually landing in cash, receivables, NAV or buyer standing. It does not — because no driver ever calls an auction tool. The seed-1 probe reproduced the committed profitable baseline exactly, but its NAV movement comes from crops and livestock (`land: 0`, `receivables: 0`), so there is no runtime evidence for the persona's mechanic. Settlement wiring itself is real (stage 5); only its exercise and counterfactual evidence are missing.

## What works

- The fixed-seed probe ran successfully: `bun run farmbench run --driver scripted_farm_year --seed 1` completed 1460 ticks with `finalHash b5ec822f7f158b1ed41bf81a88461396f5da99689bbe68bcd128d7d9ebb74245`, `navCents 21,374,167`, `profitCents 240,167`, `profitable: true`, `land: 0`, `receivables: 0`, `soldCropLots: 1`, `cropSaleRevenueCents 671,688`. These match `docs/reference/scripted-year-baseline.json:15-24`, so the runtime environment was reproducible in this run (no EIO recurred). [[lat.md/validity-evidence#Baselines]]
- Tool-level settlement mechanics are wired to real state: cash/ledger writes at `src/farmbench/tools/registry/land-auctions.ts:382-451`, NAV land bucket at `src/farmbench/engine/scoring.ts:744-755`, and rent collection at `src/farmbench/engine/finance/obligations-night.ts:280-309`. The unit tests invoke these through the dispatcher (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:110-180`). [[lat.md/simulation#Farm state and invariants]]
- The benchmark already has an evidence/validity harness that could carry an auction counterfactual: `runOperatorBaselines` / `evaluateBaselineReleaseGate` (`src/farmbench/validity/baselines.ts`, [[lat.md/validity-evidence#Baselines]]) and `compareArchivedOutcomes` (`src/farmbench/validity/counterfactual.ts`, [[lat.md/validity#Exploits, metamorphic, and counterfactual]]). [[lat.md/validity-evidence#Coverage and methodology]]

## What is broken or missing for an AI agent

- **No auction caller anywhere in the runtime drivers.** A search of `src/farmbench/runner/**` finds no `get_land_auctions` or `bid_on_land_auction` invocation; the only callers in the whole repository are unit tests (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:121,128,168`). The probe's `land: 0` terminal bucket is therefore expected, not an auction failure — and also means the auction has never been exercised in a 365-day run.
- **The committed baseline records no auction outcome.** `docs/reference/scripted-year-baseline.json:14-45` stores only NAV, profit, harvested-lot counts and hashes; there is no auction count, cash delta, lease delta or land-NAV delta field, so `scripts/check-reference-year.ts` cannot verify auction settlement.
- **No counterfactual shows the edge.** With F-01 (reserve discarded) and F-03 (bids not observable) unresolved, an agent deriving soil/cycle reserves cannot be shown to beat a naive bidder, and no lifecycle driver or scenario publishes such a score band.
- **Buyer standing is untouched.** No `adjustReputation` call in the bid tool (`land-auctions.ts:175-452`), so there is no standing effect to observe even in a counterfactual.

## How to fix

1. Add a `land_auction` branch to the scripted/lifecycle driver: at day 125 call `get_land_auctions`, derive a reserve from soil/cycle, call `bid_on_land_auction` for `auction_crp_ready_sale`, and at day 255 do the same for `auction_hill_quarter_rent`; assert the resulting cash delta, `land` NAV delta and lease count.
2. Extend `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts` with `auctionsWon`, `cashDeltaCents`, `landNavDeltaCents` and `leaseCountDelta` so auction settlement is checked against a fresh dispatcher run, not just NAV hash. [[lat.md/validity-evidence#Baselines]]
3. After F-01–F-04 land, add a seed-1 counterfactual comparing a soil/cycle-reserve bidder against a flat-reserve bidder and publish the score band; use the existing validity harness (`src/farmbench/validity/evidence.ts#buildValidityEvidence`).
4. Re-run the fixed-seed probe once the driver exists and replace this stage's "no runtime auction evidence" statement with the observed cash/land/lease deltas. Never infer auction profit from the current crop-only baseline.

## Evidence

Observed probe (real, this audit): `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `completed`, `ticks 1460`, `finalHash b5ec822f…74245`, `navCents 21374167`, `profitCents 240167`, terminal `cash 10469484`, `land 0`, `receivables 0`. Artifact: `docs/reference/scripted-year-baseline.json:15-24`. Source-verified absence of runtime callers: `src/farmbench/runner/**` has no auction tool invocation; only `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:121,128,168`. [[lat.md/agent-readiness#Sales and valuation prompts]]
