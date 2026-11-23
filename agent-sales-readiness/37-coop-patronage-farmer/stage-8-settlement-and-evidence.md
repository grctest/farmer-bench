# Stage 8 — Settlement and evidence

The final check is whether a fixed-seed 365-day year shows patronage value actually landing in cash, receivables, NAV or buyer standing. **There is no such evidence.** The one attempted seed-1 probe completed but ran the no-op driver, which has no co-op seam; the committed reference year is profitable but never joins a co-op; and no test calls `patronageNight`. What can be proven is source-level: the posting, haircut, call and write-down paths all mutate real state.

## What works

- The seed-1 dispatcher probe executed successfully with `node_modules/.bin/bun run farmbench run --seed 1`: `steps 1460`, `finalHash 5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa`, `navCents 20052656`. This confirms the 4-phase/365-day clock and no-op driver plumbing, matching [[lat.md/simulation#Phase clock]].
- `docs/reference/scripted-year-baseline.json:14-45` records completed 365-day runs for seeds 1/2/3 with profitCents 435967 / 1521078 / 1860325, `profitable: true` and one harvested lot each; `scripts/check-reference-year.ts` verifies those numbers against a fresh dispatcher run (per [[lat.md/validity-evidence#Baselines]]).
- Source-verified settlement exists for every co-op leg: cash via `applyEffects` (`src/farmbench/engine/finance/transfers-night.ts:39-60`, `src/farmbench/engine/effects.ts:124-138`), NAV via `defaultPricers.coopEquity` (`src/farmbench/engine/scoring.ts:86-87,416,432`), capital-call cash removal via `coop-system.ts:94-117`, and failure write-down via `coop-system.ts:170-215`. The dispatcher test `tests/unit/tools/wave-c-coop.test.ts:193-262` demonstrates cash and ledger deltas for the join/call/failure subset. [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **No co-op scenario or driver.** `src/farmbench/runner/scripted.ts` contains no `coop`/`patronage` call, and the reference artifact's seed-1 year therefore never creates `extendedSystems.coop`; `patronageNight` skips its body (`transfers-night.ts:28`). The profitable baseline says nothing about whether patronage is reachable in a real season. [[lat.md/validity-evidence#Baselines]]
- **The probe did not exercise the co-op tools.** The `farmbench run` default uses the `noop_loop` driver, so no `join_coop`, sale, call or failure tool was invoked. The EIO failure anticipated by the brief was **not** reproduced on this path; that limitation is recorded honestly as Info in [findings-and-fixes.md](findings-and-fixes.md) rather than claimed as a failed probe.
- **Buyer standing never moves for patronage.** `COUNTERPARTY.coop` is declared (`src/farmbench/engine/reputation.ts:26`) but no co-op code calls `recordSaleReputation`; `patronageNight` writes only cash, state equity and a notice (`transfers-night.ts:39-84`). An agent checking reputation after a distribution sees no change.
- **Taxable cash is invisible to the tax measurement**, so the "cash half is taxable when received" check cannot pass (Stage 4; `src/farmbench/engine/tax.ts:61-76`).
- No invariant ties `coop.equityCents` to the `coop_equity` ledger asset, so neither the NAV bucket nor `assertStateInvariants` will catch the Stage-2 divergence.

## How to fix

- Add a `coop_patronage` lifecycle driver/scenario (join, sell, advance to day 365, pay call, record failure) that publishes cash, equity, NAV and notice deltas for `--seed 1`, and extend `docs/reference/scripted-year-baseline.json` with it; assert a haircut NAV drop after failure.
- Write the missing `patronageNight` Night test (Stage 4) and a property test that no co-op tool can mint cash: every `coop_equity` credit must be matched by a `cash` debit.
- Either record co-op patronage against `COUNTERPARTY.coop` reputation or drop the unused key; surface the result in `buildObservation.reputation`.
- Re-run the co-op probe with a real tool-driving harness once the environment permits; do not treat the no-op 1460-step result as co-op validation.

## Evidence

Probe (real, not fabricated): `node_modules/.bin/bun run farmbench run --seed 1` → `{"steps":1460,"finalHash":"5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa","navCents":20052656}`. Artifact: `docs/reference/scripted-year-baseline.json:14-45`. Source: `transfers-night.ts:28,39-84`; `effects.ts:124-138`; `scoring.ts:86-87,416,432`; `coop-system.ts:94-117,170-215`; `reputation.ts:26`; `tax.ts:61-76`; `wave-c-coop.test.ts:193-262`; `src/farmbench/runner/scripted.ts` (no co-op references).
