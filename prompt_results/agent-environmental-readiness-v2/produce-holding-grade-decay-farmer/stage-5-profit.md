# Stage 5 — Profit

**Verdict: Grade reaches price; no fixed-seed counterfactual is published.**

## Design intent

`lat.md/enterprise-economics.md#Chains and sale paths` describes direct/specialty grade gates; `lat.md/environmental-systems.md#Environmental readiness integration` cites paired counterfactuals.

## What works

- [source-verified] Produce lots settle through the engine-controlled value (`market-system.ts`/`tools/registry/markets.ts` sale paths) and `computeNav` (`scoring.ts:757`), so a `rotted`/`chilled` downgrade lowers cash and NAV.
- [source-verified] Paired-arm machinery exists (`lifecycle-drivers-environmental.ts:121-145`).

## What is broken or missing for the agent

- [source-verified] `produce-holding-grade-decay-farmer` is not among the 134 registered lens ids; no committed seed-1 result compares a clamped lot with a warm-held lot (R-02).

## How to fix

- Add a lens spec with a careful arm calling `hold_produce` at safe midpoints and a control arm at warm/dry readings; assert NAV/cash ordering and a premium-grade gate difference (R-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Decayed grade reaches price; grade-discount coverage (Low) and no lens (Medium) remain open.
