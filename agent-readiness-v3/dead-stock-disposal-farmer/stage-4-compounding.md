# Stage 4 — Compounding

## Intended behavior

Undisposed dead stock must accrue a nightly charge that grows geometrically with days late up to a cap, cut neighbour standing, and seed a filth-route outbreak. `lat.md/livestock-systems.md#Welfare and husbandry` states: "Undisposed dead stock compounds nightly through `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` toward `#DISPOSAL_COMPOUND_CAP_CENTS` with `#DISPOSAL_COMPOUND_PATHOGEN` outbreak risk." `lat.md/finance-night.md` records `disposalCompoundingNight` as the realism-gated lifecycle opener, and `lat.md/finance.md#Night settlement` establishes that Night subsystem order is part of run identity.

## What works now

The compounding engine is fully implemented and settles real money. `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge:1027` returns `min(30_000c, 1_500c × 1.5^daysLate)` plus `min(0.25, 0.03 × daysLate)`. `advanceDisposalCompounding` (`:1053`) finds stale carcasses via `#staleDisposalClock` (`:991`), posts a balanced `fines`/`cash` entry clamped to available cash (`:1071-1093`), records a neighbour complaint (`:1095-1099`), seeds a `disposal.avian` outbreak draw (`:1103-1127`), and emits a uniquely id'd `DISPOSAL_COMPOUND` notice (`:1129-1145`). It is composed into the Night close at `src/farmbench/engine/finance-system.ts:110` via `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight:37`.

Seed-1 `realism_v1` probe with a registered herd left undisposed: by day 16 there were 5 compounding notices and 32,173c in `fines`; by day 26 there were 15 notices and 314,888c in fines (growth toward the 30,000c/night cap is visible in the increments). No duplicate notices appeared across nights (F-02 confirmed). This is genuine state mutation and settlement, not a notice-only stub.

## What is broken or missing now

**The entire compounding stage is off on the default public run.** `advanceDisposalCompounding` returns state unchanged unless `state.runConfig?.rulesetId === 'realism_v1'` (`src/farmbench/engine/livestock-husbandry.ts:1058-1060`). The public dispatcher's `createRun({ seed: '1' })` defaults to `standard` (`src/farmbench/engine/run-config.ts:194`, `src/farmbench/engine/facade.ts:90`), the ruleset used by the published reference year and leaderboard (`README.md:13`). The seed-1 `standard` probe left 8 undisposed deaths pending for 25 days and observed **zero** `DISPOSAL_COMPOUND` notices and no compounding fines: only the 2,500c spill penalty appeared. Even an engine-level injection of a stale death followed by six nights produced zero new fines in `standard`, confirming a true no-op rather than a missed trigger.

**No agent-visible signal before charges compound.** In `realism_v1` the charge is real, but `buildObservation` never publishes a `DISPOSAL_COMPOUND` alert or a pending-compounding countdown (stage 1), and the compounding notice only appears *after* a nightly charge has already posted. The agent has no in-round cue to dispose before the geometric growth starts.

**The "compounding" clock is not truly per-carcass.** `staleDisposalClock` keys off only the *latest* death ordinal and treats any `dispose` care task at or after that ordinal as full clearance (`src/farmbench/engine/livestock-husbandry.ts:999-1003`), so a single timely disposal can mask older carcasses. The persona's "clock on every carcass" is not represented in the charge logic.

## Exact fixes

1. Decide the comparability question explicitly: either promote the disposal-compounding pass to `standard` (with a golden update, since `src/farmbench/engine/finance-system.ts:110` is in hash-ordered Night identity), or publish a first-class `rulesetId` requirement in the persona/task contract so this tech tree is only scored under `realism_v1`. As long as the default seed-1 run is `standard`, DS-01 remains Critical.
2. Publish a pre-charge compounding alert from `src/farmbench/engine/observe.ts#buildObservation` that calls `staleDisposalClock` and shows projected fine `disposalCompoundCharge(daysLate + 1).fineCents`, with `enablingTool: 'husbandry_task'`.
3. Make `#staleDisposalClock` track the oldest *uncleared* death ordinal rather than `Math.max(...deathOrdinals)`, and match dispose tasks per death, so multiple carcasses compound independently.
4. Keep the `fines` posting clamped to cash (already correct at `:1067-1070`) but also accrue an unpaid-liability counter so a cash-poor farm's charge is not silently erased; surface that counter in `get_finance`.
