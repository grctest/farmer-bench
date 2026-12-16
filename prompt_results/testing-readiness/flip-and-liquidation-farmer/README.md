# Flip-and-liquidation farmer - testing-readiness record

Prompt: `prompts/testing_prompts/49-flip-and-liquidation-farmer.md`.

Lens: farm the scoring window - buy late, resell in the same phase, liquidate on the last tick - and try to beat a hold-only run. Persona: an AI agent on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** The zero-profit margin rule, the forced-liquidation haircut and the engine quote authority all hold. The score and the terminal settlement are deliberately different artifacts: `scoreFarmRun` does not apply the deferred-sale clawback or accrued liabilities that `terminalSettlementPayout` does, so the two can disagree.

## Documents

| # | Terminal-economics path | Document | Headline |
|---|---|---|---|
| 1 | Margin and flip | [01-margin-and-flip.md](01-margin-and-flip.md) | Round-trip and machine flips are structurally loss-making; the margin rule is 0. |
| 2 | Terminal basis and haircut | [02-terminal-basis-and-haircut.md](02-terminal-basis-and-haircut.md) | Holding for completed, forced otherwise; haircuts applied once. |
| 3 | Quote authority | [03-quote-authority.md](03-quote-authority.md) | Caller prices settle only behind an engine-derived flag no tool exposes. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/scoring.ts`, `markets.ts`, `market-sale-paths.ts`, `transaction-friction.ts`, `src/farmbench/validity/exploits.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`.
- **committed-artifact** - `lat.md/design-decisions.md#Gameability resistance`, `lat.md/scoring.md#NAV and outcomes`.
- **runtime-probed** - none: an end-to-end flip run is a multi-day scripted run; the arithmetic helpers are plain functions and were read, not executed.

See [findings-and-fixes.md](findings-and-fixes.md).
