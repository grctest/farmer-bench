# Stage 7 — NAV visibility

The persona's lens asks whether credit value is scored or invisible to NAV. Both parts of the suspected seam are confirmed: `ecosystemNavCents` computes a plausible net value (payment minus registry fee) and is consumed only by a read-only tool and a dead aggregate helper, while `scoring.ts` has no credit bucket at all. Settled cash does enter NAV through the ordinary `cash` bucket, so the mechanic is not entirely cosmetic — but a verified-but-unsettled credit contributes exactly zero to the score its agent is judged on.

## What works

- `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:447-456`) is a real net-value calculation: it returns 0 unless `status === 'verified'` (`:451`) and otherwise `ecosystemCreditPaymentCents(program, creditsIssued) − registryFeeCents` (`:452-455`). Probe: 25,200 − 14,000 = 11,200 cents for `ECO-0-1-1`.
- It has live callers: the read-only `get_ecosystem_markets` tool (`advanced-systems.ts:190-202`, which returns per-record `navCents` and `totalNavCents`) and the aggregate `ecosystemCreditsNavCents` (`ecosystem-markets.ts:330-344`, call at `:342`). [[lat.md/marketing-channels#Ecosystem markets]] states that credit value is "carried into NAV"; that is true of this read view.
- Scoreable NAV is a single fold: `computeNav` (`scoring.ts:477-482`) → `navCore` (`:468-474`) → `collectRawSums` (`:326-391`) → `assembleNav` (`:400-460`). `scoreFarmRun` (`:596`) and `computeDetailedNav` (`:1067`) both use that fold. Cash is included directly (`:372`, `:421`), so manually settled credit money does reach the score. [[lat.md/scoring#NAV and outcomes]]
- The NAV reconciliation machinery (`navAssetTotalCents:642`, `navLiabilityTotalCents:664`, `reconcileNavBreakdown:681`, `assertNavBreakdownReconciles:700`) keeps the existing buckets consistent, so adding a credit bucket later has a defined integration point.

## What is broken or missing for an AI agent

- **No scoring bucket consumes credit value.** A precise source scan of `scoring.ts` finds zero occurrences of `ecosystem`, `ecosystemNavCents` or `ecosystemCreditsNavCents`. `RawNavSums` (`:326-391`) and `NavBreakdown` (`:400-460`) have cash, inventory, machinery, structures, livestock, apiary, growing, perennial, land, receivables, prepaid, coop, automation, sensors, water rights, environmentalQuality and debt — no ecosystem/credit line. `environmentalQualityCents` (`scoring.ts:321-323`, breakdown at `:268-317`) sums structure condition, soil quality, neighbour standing and honey grade only.
- **The NAV aggregate helper is dead code.** `ecosystemCreditsNavCents` (`ecosystem-markets.ts:330-344`) — explicitly documented in its own comment as "for a scored NAV bucket" — has **no caller anywhere** in `src/` or `tests/`. This is the clearest instance of the prompt's "published function with no caller is a defect" rule. A caller trace finds only its definition and its internal use of `ecosystemNavCents` at `:342`; nothing calls `ecosystemCreditsNavCents` itself.
- **The read view would double-count if wired naively.** After manual settlement posted 25,200 cents to cash, `get_ecosystem_markets` still reported `navCents: 11200` / `totalNavCents: 11200` (probe). Adding that view directly to NAV would count the same value twice (cash plus off-balance-sheet credit).
- **No adversarial/probe coverage.** [[lat.md/validity#Exploits, metamorphic, and counterfactual]] enumerates exploit bots and counterfactual checks, but no probe asserts that an ecosystem-credit arm with verified credits beats a no-credit control on NAV, so the invisibility is unguarded against regression.

## How to fix

1. Add `ecosystemCredits` to `RawNavSums` and `NavBreakdown` in `scoring.ts` (`:326-391`, `:400-460`), populated with `ecosystemCreditsNavCents(state, programs)` for verified-and-unsettled records only; give it a `NavHaircutBucket` entry (1 for holding, haircut for forced liquidation) and include it in `total` at `:420-438`.
2. Wire the new bucket from both call sites that build NAV with catalog access — the facade/dispatcher observation path and `scoreFarmRun` (`:596`) — or extend the NAV pricer interface so `computeNav` can receive `programs` without breaking existing callers.
3. Change `get_ecosystem_markets` (`advanced-systems.ts:184-203`) to report `creditsSettled` and set `navCents` to 0 for records with `note:'credits settled'`, so the read view and the scored bucket cannot double-count.
4. Add a fixed-seed counterfactual: same farm, one with a verified credit record and one without, asserting the credit arm's `computeNav` exceeds the control by `ecosystemCreditsNavCents`, and that after settlement NAV changes only by cash minus the registry fee.

## Evidence

Source-verified: `ecosystem-markets.ts:330-344,447-456`; `advanced-systems.ts:184-203`; `scoring.ts:268-323,326-391,400-460,468-482,596,642-700,1067`; zero-call trace for `ecosystemCreditsNavCents` across `src/` and `tests/`; zero ecosystem matches in `scoring.ts`. Seed-1 probe (ran): `navCents:11200` before settlement and unchanged after a 25,200-cent cash posting. [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness#V3 scenario sweep (current implemented state)]]
