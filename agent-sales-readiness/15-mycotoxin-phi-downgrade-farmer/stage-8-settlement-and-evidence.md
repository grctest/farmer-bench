# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the penalty value actually landing in cash, receivables, NAV or buyer standing? **The settlement plumbing is real**, but there is no year that isolates the persona's penalties, and this session's single probe is not reproducible. PHI/downgrade value reaches cash through `sellSpotLot` and the graded quote; residue failure honestly debits cash/fines and standing; wet-held grain loses value as Night shrink. The remaining problem is evidentiary: no committed or run-able scenario binds these specific penalties to a 365-day NAV delta.

## What works

- `sellSpotLot` (`src/farmbench/engine/markets.ts:376-465`) posts `revenueCents = grossRevenueCents − dryingFeeCents` to `cash` or `receivables` (`settlementAccount` at `:386,427-445`), reduces the *named* lot's quantity and value pro rata (`:409,432-444`), and supports deferred-pay receivables. `sell_spot` passes the grade-adjusted `effectivePrice` into it (`src/farmbench/tools/registry/markets.ts:474-538`), so the PHI/mycotoxin `sample` haircut reaches the ledger. [[lat.md/events-markets#Markets and prices]]
- Reputation/standing is a real settlement effect: `recordSaleReputation` follows the elevator sale (`markets.ts:539-543`) and residue failure decrements `livestock_buyer` standing by 10 (`src/farmbench/tools/livestock/registry-livestock-sales.ts:321-347`); apiary standing is derived from settled contracts and residue history (`src/farmbench/engine/bees.ts:139-158`). [[lat.md/marketing-channels#Direct channels]]
- NAV is operator-visible and scoring-backed: `buildObservation.finance.navCents` uses `terminalNavCents` (`src/farmbench/engine/observe.ts:1243-1245`), [[lat.md/simulation#Farm state and invariants]] documents the invariant gate, and [[lat.md/validity-evidence#Baselines]] records committed opening/terminal NAVs. The probe run published a full score breakdown with cash, inventory, machinery and NAV buckets.
- Settled value is protected from caller marks: `settledLotPriceCents` documents that no sale caller can enter a price (`src/farmbench/engine/market-sale-paths.ts:101-108`), and `sell_product` rejects price args (`registry-livestock-sales.ts:156-168`). [[lat.md/agent-readiness#Post-v2 remediation pass (current implemented state)]]

## What is broken or missing for an AI agent

- **F-07 — runtime is not reproducible.** The brief and reference audit document `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p `Input/output error` on every `bun` binary. In this session `bun` was not on PATH; `/workspace/.tools/bun` ran one seed-1 driver probe successfully (1460 ticks, `navCents` 21,601,967, `profitCents` +435,967, `finalHash` c67567c5…), but this disagrees with the committed seed-1 artifact (terminal NAV 24,908,960, profit −509,040, hash 5d7456c8…). The finding is the *unreproducibility and divergence*, not a fabricated number: no second probe was run. [[lat.md/validity-evidence#Archive and drift comparison]]
- **F-08 — no penalty-specific evidence.** The single harvested lot in the committed baseline does not record a grade, a residue test or a wet-holding history, so the artifact cannot prove the persona's penalties landed in cash/NAV. [[lat.md/validity-evidence#Coverage and methodology]] calls for methodology checks reconciling claims to persisted data; none isolates PHI/mycotoxin/residue.
- **Grade bypass risk** (stage 4, F-04) means even when a `sample` lot settles, a booked value above the quote can escape the haircut, weakening the cash-level proof.
- **Profitability is not floor-enforced** ([[lat.md/validity#Calibration and performance]], [[lat.md/validity-evidence#Baselines]]): `scripts/check-reference-year.ts` does not enforce a floor because shipped economics do not clear one on all seeds, so a penalty-avoiding agent has no published score target to beat.

## How to fix

- Make the probe reproducible: pin a single `bun` path in the audit harness, document the `reference:year` flags (`allFields: true`) needed to match `docs/reference/scripted-year-baseline.json`, and add a resolver that fails with a clear message instead of silently drifting config.
- Add a penalty-tagged counterfactual (stage 7 fix) whose final hash, profit and grade/residue fields are committed beside the baseline; extend `scripts/check-reference-year.ts` to assert the compliant arm's cash exceeds the breached arm's.
- Once F-01/F-04 land, add a V-gate asserting every `sample`-graded sale in the run settled below its ungraded market quote and that no residue-failed lot credited sale proceeds.

## Evidence

Source-verified: `markets.ts:376-465` (engine) and `tools/registry/markets.ts:474-538`; `registry-livestock-sales.ts:321-347`; `observe.ts:1243-1245`; `bees.ts:139-158`; `market-sale-paths.ts:101-108`; [[lat.md/simulation]], [[lat.md/validity-evidence#Baselines]], [[lat.md/validity-evidence#Archive and drift comparison]]. Probe: one real seed-1 run is recorded in the folder README; the brief documents its general unavailability. All numbers in this folder are either read from source/artifacts or from that single recorded run — none are invented.
