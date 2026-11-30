# Stage 5 — Profit

No fixed-seed season can show a real cost of heavy grazing versus rest plus drench, because the only cost path (health/intake) is unwired; **source-verified** for the mechanism, **not runtime-probed** for any season.

## Trace

- Withdrawal is live and respected at sale: `drench` records a 48-tick withdrawal (`tools/livestock/registry-livestock-parasites.ts:149`) and `runDrenchDecision` a 14-day one (`engine/herd-work.ts:367-375`); `recordTreatment`/`withdrawalTicksRemaining` gate sales (`engine/livestock-health.ts`, `engine/livestock-sale-gate.ts`). So a drench is not free of a sale delay.
- `src/farmbench/engine/scoring.ts#computeNav` (`:757-760`) consumes inventory, livestock, growing and receivables buckets via `navCore`. It has **no parasite-load bucket** and cannot see paddock condition except through state already mutated by other systems.
- Because stage 4 never changes intake/health, heavy grazing and rest-plus-drench differ only in forage ceiling and the drench fee. The requested "real cost of heavy grazing" cannot arise.

## Verdict

**Not established.** Technical support for the loop is partial; economic differentiation is source-impossible until the health seam is wired. Per prompt §2 no dispatcher probe was run, so no seed-specific claim is made. Fix: G-F1.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: FEC/drench/withdrawal programme is live but disconnected from grazing history (Medium); no priced rest-vs-heavy-graze counterfactual. Open lens-level caveats: Medium FEC/drench enabling path disconnected from grazing history (see findings-and-fixes.md).
