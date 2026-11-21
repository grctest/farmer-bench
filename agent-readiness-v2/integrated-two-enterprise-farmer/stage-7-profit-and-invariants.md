# Stage 7 — Profit and invariants over the full 365-day season

Final check: can both enterprises coexist all season without invariant failures, and does a fixed seed end profitable?

## Intended behavior

`lat.md/simulation.md#Farm state and invariants` says one aggregate `FarmState` is guarded by a single fail-fast gate on every tick and snapshot read. `lat.md/design-decisions.md#Evidence over claims` and `lat.md/validity-evidence.md#Baselines` require artifacts, but explicitly state the baseline is **not** a profitability floor. The root `README.md:3` states the 365-day reference is not reliably profitable and FarmBench is "not yet a complete, proven-playable scored benchmark."

## What works now

- **Dual-domain state is structurally valid.** `FarmState` is one aggregate with global arrays (`fields`, `livestock`, `apiary`, `workOrders`, one ledger/finance). `activeDomains()` flips flags when arrays become non-empty (`src/farmbench/engine/active-domains.ts:11-35`). The seed-1 probe added two herds and one apiary with no state divergence.
- **Invariants are global and presence-agnostic.** `assertStateInvariants` composes ~45 checks in fixed order with per-domain modules (`src/farmbench/engine/state/invariants.ts`, `invariants-livestock.ts`, `invariants-extra.ts`, `manure-invariants.ts`, etc.); `assertUniqueIds` covers bound machine/operator ids globally. No single-domain assumption fails merely because two enterprises exist.
- **The duplicate-notice crash class is FIXED.** `uniqueNoticeId` suffixes repeated notice bases (`src/farmbench/core/ids.ts`), applied across inputs, markets, bees, livestock, finance, labor, machinery, etc. (`agent-readiness/implementation-status.md#Duplicate-notice invariant crash — fixed`). This closes the v1 cross-domain multiple-seam-action crash pattern (IE-14 partial).
- **Quality/state invariant crashes are FIXED.** Agronomy/phenology quality clamps, compost N via `applyNutrientFlux`, crop shrink quantization, forage rounding, `GENETICS_LEDGER_CAP 400` (`implementation-status.md#Quality / state-invariant crashes — fixed`; `lat.md/crop-operations.md#Specialty post-harvest...`).
- **Ledger posting crashes are FIXED.** Balanced futures settlement and insurance-night skips non-positive premiums (`implementation-status.md#Ledger-posting crashes — fixed`; `lat.md/events-markets#Contracts and futures`).
- **Both domains advance every tick** and canonical system order is enforced (`src/farmbench/engine/tick.ts:18-34`). Determinism uses seed-addressed streams (`src/farmbench/core/rng.ts#RNG_STREAMS`, `lat.md/simulation.md#Determinism`).

## What is broken or missing now

1. **Fixed seed 1 is not profitable (IE-8 STILL-OPEN).** `docs/reference/scripted-year-baseline.json:16-24`: `profitCents: -5,549,834`, `profitable: false`; seeds 2/3 also negative. Fixed household draw ($3k/month), $225/acre rent and feed exceed one field's revenue (`implementation-status.md#Remaining work...`). No profitability floor is enforced (`scripts/check-reference-year.ts`, `lat.md/validity-evidence.md#Baselines`).
2. **No full-season two-enterprise probe exists (IE-8).** The published script is crop + layer; there is no baseline for cattle+crop or bees+crop, so "ends profitable with two linked domains" is unmeasured. (Our probes covered opening-phase seams, not 365 days.)
3. **Both sale sides cannot settle in-season for either chosen pair.** Beef manure is `UNSUPPORTED` (IE-3), hay has no sale path (IE-9), pollination weather is a binary switch and contract hives are excluded from yield (IE-7), honey grade still misvalued at harvest (IE-6 residual).
4. **Invariants remain night-only by default (IE-11).** `src/farmbench/engine/facade.ts:263-265` validates only at Night unless `FARMBENCH_VALIDATE=always` / `validateAlways` is set (`src/farmbench/settings.ts`). A two-domain corruption can persist up to a day.
5. **No cross-domain/shared-capacity invariant exists (IE-4b).** Nothing asserts bound machines ≤ operable fleet or that scheduler resources reflect the farm as an invariant (capacity is derived but not asserted globally); `assertDomainCapabilities` is still uncalled (IE-11).
6. **The one global reservation sweep can trip jointly (IE-4b).** `assertWorkOrders`' fertilizer-reservation check sums reservations across domains against one inventory, with no domain-level diagnostic (`src/farmbench/engine/state/invariants.ts`).
7. **Night automation effects vanish every night (IE-2).** `src/farmbench/engine/scheduler/index.ts:957,1015` rebuilds `working` from pre-automation `state`. Standing cross-domain automation is effectively notice-only.
8. **`hoof_trim` session dead end and `autoResumeDecision` unwired** remain as carried still-open items (stages 3 and 5).

## Verification

Published baseline plus source verification of invariants, tick order, validation gating, and the night rebuild. Fixed-seed probes covered orientation, both second-enterprise registrations, forage→feed, bee placement, and manure (beef `UNSUPPORTED`, feedlot `OK`). A full 365-day two-enterprise driver was not run because none is shipped. No live model provider used.

## Exact fixes

- Ship deterministic two-enterprise drivers (cattle+crop forage and/or bees+crop pollination) with published fixed-seed baselines; calibrate until at least one seed clears a positive-NAV gate once both sale paths settle.
- Enable per-tick validation for two-domain runs, compose `assertDomainCapabilities`, and add a shared-capacity invariant (`boundMachineIds` ≤ operable fleet; scheduler resources == `capacityResourcesForState(state)`).
- Give reservation/invariant failures a domain-level diagnostic.
- Fix the night clobber (stage 3) and wire `autoResumeDecision` (stage 5) so standing cross-domain work is not silently lost.
