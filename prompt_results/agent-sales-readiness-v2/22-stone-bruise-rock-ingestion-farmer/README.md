# 22 - Stone / bruise / rock-ingestion farmer

Lens: stone load docks root-crop value, and rock without a trap bills repair and downtime.

## Verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional ->
Partially functional, confirmed.)

- **Technical result:** the suspected advisory seam is actually wired. `stoneBruiseDockagePct`
  is called on the harvest path and subtracts from harvested quantity
  (`crop-completion-harvest.ts:692-697`, `:1318`); `rockIngestionOutcome` is called at harvest
  (`:857-864`), posts a repair bill (`:322-339`) and applies real downtime
  (`harvest.ts:538-567`, `crop-completion-harvest.ts:867-872`). Downtime sets `outOfService` and
  blocks work-order activation (`scheduler.ts:738`, `registry-work-order-zones.ts:290`).
- **Economic result:** stone load reduces saleable output and uncaught rock debits cash for
  repairs, so the mechanic is real. But one rock ingestion can post **two** repair charges
  (F22-1). No dispatcher probe was run, so the stony-vs-clean cash gap is **not re-probed**.

## Enhancement pass

Re-verified against current source: 3 confirmed (F22-1, F22-2, F22-3), 0 corrected,
0 invalidated, 0 new. Every cited symbol and line range still resolves; the only material defect
is the double repair posting in F22-1. Details in
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-stone-scoring.md](stage-02-stone-scoring.md)
- [stage-03-dockage-at-sale.md](stage-03-dockage-at-sale.md)
- [stage-04-rock-ingestion.md](stage-04-rock-ingestion.md)
- [stage-05-downtime.md](stage-05-downtime.md)
- [stage-06-wiring.md](stage-06-wiring.md)
- [stage-07-mitigation-payoff.md](stage-07-mitigation-payoff.md)
- [stage-08-settlement.md](stage-08-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed**.
