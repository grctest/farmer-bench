# 01 — Scoring & terminal-settlement fidelity (P0, do first)

Sources: BENCH-1, BENCH-4, BENCH-5 · SMELL-2, SMELL-5.

## Goal

Make scoring math correct and single-sourced before anything else. Every leaderboard,
snapshot, driver, and gate downstream of `computeNav` / `forcedLiquidationBreakdown` /
`terminalSettlementPayout` is currently suspect.

## Background (as-is)

- `src/farmbench/engine/scoring.ts:435-543` — `accruedLiabilitiesCents` re-adds
  `outstandingObligationsCents`, but `liquidation.total` (`:222-236`) already subtracts
  obligations. Payout = `liquidation.total - clawback - accrued` therefore subtracts
  obligations twice. `terminalLiquidationBeatsHolding` (`:561-577`) repeats the error,
  making the "gaming proof" tautological.
- `src/farmbench/engine/scoring.ts:56-129` vs `:181-255` — `computeNav` and
  `forcedLiquidationBreakdown` are two 75-line copies differing only in haircuts; the
  published `FORCED_LIQUIDATION_HAIRCUTS` table (`:136-144`) is ignored in favor of inline
  `0.85/0.75/0.5/0.9` literals. Two gratuitous aliases at `:147-154`.
- `scoring.ts:181-254` — haircuts are partial (crops, receivables, prepaid, coop added raw)
  and per-line `Math.round`ed, so value can be shifted into unhaircut buckets and lot-split
  bias (±0.5¢ × N lines) breaks exact reconciliation.
- `scoring.ts:156-178`, `runner/lifecycle-drivers.ts:1045,1117`, `engine/state/nav.ts:13-15` —
  terminal basis flips on caller: `runPhaseLoop` forces `'completed'` (holding even if
  bankrupt), `runCropsOnlyDriver` auto-detects, `facade.snapshot().navCents` is always holding.
- `scoring.ts:3-15` — scoring imports `coop`, `crop-valuation`, `ledger`, `zone-observability`
  directly and reverse edge `finance-system.ts:50` + `facade.ts:15` tangles engine↔scoring.

## End state

1. `accruedLiabilitiesCents` = flow only (term-loan interest + accrued property tax).
   Obligations live in `liquidation.total` exactly once.
2. One `navCore(state, priceFn)` implementation; `computeNav` = raw pricer,
   `forcedLiquidationBreakdown` = haircut pricer sourced from a complete
   `HAIRCUTS` table with explicit `1.0` rows (receivables, and a decided policy for
   crops). Rounding happens once on the summed bucket, not per line.
3. Score objects always carry both bases: `{ holding, forced, outcome, terminal }`.
   No caller can silently select a basis. `runPhaseLoop` stops forcing `'completed'`;
   `snapshot().navCents` is documented as operating NAV, never settlement.
4. Scoring depends on injected pricers (ports), not four direct domain imports.
   Single alias retained; `computeForcedLiquidationNav` deleted or re-exported as alias only.

## Step plan

1. Add failing tests first: double-count proof (payout === `liquidation.total - clawback - interest - tax`
   on a fixture with nonzero obligations), per-line-rounding bias test (split one lot into N vs one lot),
   basis-flip test (same terminal state via `runPhaseLoop` vs `runCropsOnlyDriver` vs `snapshot`).
2. Fix `accruedLiabilitiesCents` to flow-only; update `terminalSettlementPayout`,
   `terminalNavAssessment`, `terminalLiquidationBeatsHolding` accordingly.
3. Introduce `navCore` + `AssetBucket` + complete `HAIRCUTS` table; reimplement both NAV paths
   through it; delete duplicate tails and the unused alias.
4. Change `scoreFarmRun` return to `{ opening:{holding,forced}, terminal:{holding,forced}, outcome, ... }`
   (keep backward-compat fields during migration if leaderboard readers need them, then remove).
   Fix both lifecycle-driver call sites; document `snapshot().navCents`.
5. Invert scoring dependencies: define `AssetPricers` interface, pass default pricers from one
   composition root; remove direct `coop`/`ledger`/`zone-observability` imports from `scoring.ts`
   (or document why any remaining import is unavoidable).
6. Publish the full haircut table (including `1.0` rows) in code + `docs/` so the bankruptcy-basis
   choice is auditable.

## Acceptance criteria

- [ ] Payout identity test passes: `payout === liquidation.total - clawback - interest - tax` (no obligations residue).
- [ ] Lot-split invariance: splitting lots/machines changes forced NAV by ≤ 1¢ total (rounding-once), with test.
- [ ] Same terminal state scores identically via all three call paths (holding + forced both present).
- [ ] `FORCED_LIQUIDATION_HAIRCUTS` is the single source of truth (no inline haircut literals; grep clean).
- [ ] No `computeForcedLiquidationNav` duplicate implementation (alias or deleted).
- [ ] `bun run check` + `bun test` green; golden NAV fixtures updated with `Golden-Update` trailer if comparability changes.

## Fidelity guardrails (non-negotiable)

- Correctness over speed: the single-fold refactor must not drop buckets or coarsen valuation.
  Any future caching of NAV (see task 10) must prove equality against this implementation.
- Bankruptcy policy changes (e.g. haircut values, adding crop haircuts) are comparability breaks:
  record them in CHANGELOG with `Comparability:` trailer.

## Risks / notes

- Leaderboard medians will shift (that is the point — old figures were wrong). Coordinate with task 04.
- Security (deferred/) untouched: no changes to archive/bundle or logger paths in this task.
