# Greenhouse / protected high-value crop farmer — audit index

**Persona:** AI agent growing high-value crops in a greenhouse/nursery and selling through postharvest and direct channels: build a protected structure, enable/adjust climate nightly, raise transplants, plant catalog crops, scout sticky cards, release beneficials, harvest, run a wash/pack/cool/grade line, and sell direct/specialty. No livestock, bees, broad-acre grain or a processing factory.
**Verdict:** Partially functional. The protected-cultivation, greenhouse-climate, transplant and postharvest seams are source-verified with live Night callers and engine-authoritative pricing; economic viability is not verified and no runtime probe was authorized.

## Evidence posture

- Source-verified by direct reads of non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider or dispatcher probe was run (no explicit operator authorization). Runtime: **not re-probed**.
- Recorded persona parameters (no evidence derived from them): `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days.
- `lat.md/navigation.md` was unreadable (filesystem I/O error); see `verification.md`.

## Stage documents

1. [Orientation](stage-1-orientation.md) — structure/climate status, postharvest, observation.
2. [Capital and setup](stage-2-capital-and-setup.md) — `build_protected_structure`, `enable`/`climate`, Night energy.
3. [Transplants](stage-3-transplants.md) — batch raising/planting, one-time consumption, establishment bonus.
4. [Planting and tending](stage-4-planting-and-tending.md) — greenhouse scout/beneficials, label/REI, weather windows.
5. [Harvest and postharvest](stage-5-harvest-and-postharvest.md) — line capacity, graded lots, caller-price rejection.
6. [Sale and profit](stage-6-sale-and-profit.md) — direct/specialty/marketing channels, receivables, capital payback.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — structure/climate/transplant/postharvest chains have live callers; some probe-required gating and advisory seams remain. |
| Economic viability | Not proven; no seed-specific protected-cultivation margin published. |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| GRH-01 | High | Protected-cultivation economics unproven; structure/line capital and nightly energy not shown to repay within 365 days for this persona. |
| GRH-02 | Medium | `advanceProtectedNight` reaches Night only via `runNightAutomations` in the scheduler, not via `createLaborSystem` as the prompt expects; wiring exists but at a different owner than cited. |
| GRH-03 | Medium | Sticky-card observations are bounded/noisy and can hide true pest pressure; `scout`/`beneficials` effects must be verified through the yield factor, not the card count. |
