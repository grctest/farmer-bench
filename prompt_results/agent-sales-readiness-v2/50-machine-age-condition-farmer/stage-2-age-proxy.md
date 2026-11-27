# Stage 2 — Age proxy

**Question.** Does `machineAgeYears` derive age from hours and is it used beyond display? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `machineAgeYears(engineHours)` (`src/farmbench/engine/machinery.ts:1450-1456`) returns `floor(hours/1000)`; `machineAgeYearsAt` (`:1465-1479+`) prefers persisted `acquisitionYearIndex`/`acquisitionDay` and falls back to the hours proxy, so idle kit still ages.
- `[SV]` Live callers: `realisticResaleValueCents` at `:486-489` (resale/NAV) and `auctionRealisedGrossCents` via `:1593` (hammer); also echoed in `sell_machine` result at `registry/machinery.ts:1619`.

No display-only defect.
