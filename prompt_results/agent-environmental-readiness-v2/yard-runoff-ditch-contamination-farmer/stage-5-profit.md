# Stage 5 — Profit

A fixed-seed wet year cannot show a standing or compliance cost for an uncontained yard versus a contained counterfactual; **source-verified** for the wiring gap, **not runtime-probed** for any season.

## Trace

- Contained/uncontained state is not persisted from any public enabling tool (stage 1/2), so a counterfactual cannot be set up through the tool surface.
- Standing is economic: `community.ts#communityStandingMultiplier` (`0.95 + standing/1000`) and `#communityTermsMultiplier` price neighbour terms; `computeNav` (`src/farmbench/engine/scoring.ts:757-760`) does not carry a standing bucket directly, so the cost would have to flow through priced transactions.
- The only live runoff-price path is the separate manure-spreading lottery (`tools/registry/manure.ts:503-614`), which cannot be attributed to yard containment.

## Verdict

**Not established.** Technical support for routing math exists but the loop is severed before settlement; no profit difference can be sourced. Per prompt §2 no dispatcher probe was run. Fix: Y-F1/Y-F2.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: A contained-vs-uncontained cost cannot be expressed until the Night caller uses state.
