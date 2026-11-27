# Stage 1 — Orientation

**Question.** Does `buildObservation` surface machine condition, book value and resale estimate? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:1144-1152` publishes `slices.assetSales.machines` with `machineId`, `quoteCents: realisticResaleValueCents(machine, machine.condition, clock)`, `bookCents: machineBookValueCents(machine)` and `enablingTool: 'sell_machine'` (`:1151`). Condition is also on the machine record used by `realisticResaleValueCents` (`src/farmbench/engine/machinery.ts:477-491`).
- `[SV]` The registry tool `sell_machine` exists (`registry/machinery.ts:1493`) and is reachable (`registry.ts:181`), so the advertised enabling tool resolves.
- `[SV]` `lat.md/scoring.md#NAV and outcomes` frames the machinery bucket that `quoteCents`/`bookCents` feed.

No defect.
