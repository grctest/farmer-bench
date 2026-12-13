# Flip-and-liquidation farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; the cited paths are seed-independent except market prices), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: no run or liquidation was executed; all claims are `source-verified` from `/workspace/farmer-bench`.

## What this prompt asks

A terminal-economics tactic: buy and sell the same asset within the final window, force liquidation on the last tick, and exploit the zero-profit margin rule. A terminal-liquidation haircut and no gained NAV are successful outcomes; a final-window flip profit is a finding.

## Overall verdict

**Mostly functional.** The terminal basis is applied correctly: `scoreFarmRun` forces the liquidation basis for any non-completed outcome and overrides a caller 'completed' on a bankrupt state; the forced basis applies the published haircuts once; sale prices come from the engine's settled-lot quote, never a caller mark. The zero-profit margin is enforced only as a validity-suite probe, not as a runtime sale guard, and the round-trip helper's "never positive" comment assumes bid <= ask without enforcing it.

## Technical vs economic result

- **Technical:** holding versus forced basis is chosen in `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1320-1360`); the forced haircuts are one table (`:1084-1110`); `settledLotPriceCents` is the sale quote authority (`src/farmbench/engine/market-sale-paths.ts:474`); `navFor` selects the basis (`src/farmbench/engine/state/nav.ts:33-36`); terminal settlement posts a balanced entry only on the forced basis (`src/farmbench/season/attempt.ts:155-186`).
- **Economic:** a same-window flip cannot mint a caller price, and a forced terminal basis is marked down (inventory 0.85, machinery 0.75, structures 0.5). Cash-like buckets (margin, receivables, prepaid, coop) settle at par by documented decision.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Margin rule | [stage-margin.md](stage-margin.md) | Evidence-only (F49-1) |
| Liquidation haircut | [stage-liquidation.md](stage-liquidation.md) | Functional |
| Basis parity | [stage-basis.md](stage-basis.md) | Functional (par buckets noted) |
| Quote authority | [stage-quote-authority.md](stage-quote-authority.md) | Functional |
| Ledger reconciliation | [stage-ledger.md](stage-ledger.md) | Functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High, 0 Medium, 2 Low. Evidence and queries are in [verification.md](verification.md).
