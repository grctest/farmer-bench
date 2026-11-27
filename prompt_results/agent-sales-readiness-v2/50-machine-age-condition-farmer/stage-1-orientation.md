# Stage 1 — Orientation

**Question.** Does `buildObservation` surface engine hours, condition and full-condition value before a decision? **Verdict: PARTIAL.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:1144-1152` publishes `machineId`, `quoteCents: realisticResaleValueCents(machine, machine.condition, clock)`, `bookCents: machineBookValueCents(machine)` and `enablingTool:'sell_machine'`.
- `[SV]` `quoteCents` embeds hours/age/condition math (via `realisticResaleValueCents`, `src/farmbench/engine/machinery.ts:477-491`), but the slice does not print `engineHours`, `condition`, `fullConditionValueCents` or `ageYears`. Those appear in the sale result (`registry/machinery.ts:1614-1620`) only after committing.

**Finding (LOW).** An agent cannot read the depreciation inputs before deciding. **Fix:** add `condition`, `engineHours`, `fullConditionValueCents` and `ageYears: machineAgeYearsAt(machine, clock)` to `slices.assetSales.machines`.
