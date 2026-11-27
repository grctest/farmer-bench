# Stage 7 — Determinism

**Question.** Is seeded noise reproducible under a fixed seed? **Verdict: SOURCE-VERIFIED deterministic; NOT PROBED.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex,'auction','machine',machineId), 0)` (`machinery.ts:1598-1604`) is a pure function of seed, day, year, machine id and the registered stream — `lat.md/simulation.md#Determinism` documents the address-by-seed/stream/day design.
- `[SV]` Both `settle_machine_auction` (`machinery-auction.ts:186,202`) and `get_quote` (`quotes.ts:500`) recompute from the same inputs, so identical state+seed should yield an identical hammer.
- `[SV]` Caveat: observation uses `energyWeatherSeedForState(state)` while settlement uses `context.seed` (stage 1), which can break the equality in practice.

`[RP]` No same-seed double run was executed. **Fix:** unify the seed source, then add a fixed-seed assertion that two settlements produce the same `grossCents` and `noisePct`.
