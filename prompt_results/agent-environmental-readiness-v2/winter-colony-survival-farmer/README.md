# The winter-colony-survival farmer

Audit of FarmBench's overwintering-survival model for honey-focused apiaries, from the perspective of an AI agent running a fixed-seed 365-day season and trying to turn a profit on colony survival.

Re-derived from the current tree on 2026-12-28 for `prompts/environmental-prompts/37-winter-colony-survival-farmer.md`.

## Verdict

**Conditionally ready — the overwintering model is live and consequential, but the honey-profit loop has two hard blockers.**

- **Winter survival, feed shortfall, queen failure and Varroa carryover are live, state-mutating, and calibrated.** A fixed-seed probe showed a fed/treated apiary ending with 3/4 survivors at full health (`MITE=0.08`, apiary value 51,273c) versus an untreated apiary ending with 2/4 survivors at health 0 (`MITE=1.00`, apiary value 0c). Winter loss is not cosmetic.
- **Honey cannot be sold through the public tool surface.** `harvestApiaryHoney` creates lots with no origin/traceability stamp, so `sell_product` rejects them with `TRACEABILITY_INCOMPLETE`; no tool can repair the lot lineage. This blocks the honey-focused profit path.
- **Pollination contracts cannot pay the farm.** Every offer names one of the farm's own fields, so `pollinationContractIsInternal` marks every accepted contract `internal` (no deposit, no fee, `nightPayableCents = 0`).
- **A winter Varroa treatment is blocked by residual honey.** Harvest floors to whole pounds, leaving ~0.2 kg on the hive; `manage_bees action=treat` then returns `LABEL_VIOLATION` unless `force: true`, which condemns the crop and sets a farm-wide chemical-residue flag that blocks all honey sales.
- **In a single 365-day run, winter loss settles on the final tick (day 365 night).** Spring recovery of survivors is only visible with `--years 2+`.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read and traced in current `src/` and `lat.md/`. |
| `runtime-probed` | Executed against current `src/` with fixed seed `1` through `findTool(...).invoke(...)` and/or the apiary tick system (`/tmp` probe scripts, not committed). |
| `unit-test` | Executed the repository's existing test suite for apiary coverage. |

Test baseline at audit time: `bun test` over the six apiary test files produced **48 pass / 4 fail**. The four failures are contract tests that call `accept_contract` without a `fieldId` after the field-binding requirement was added.

## Report contents

- [01-orientation.md](01-orientation.md) — can the agent see colony strength, feed stores, queen status and mite load before winter?
- [02-winter-survival-curve.md](02-winter-survival-curve.md) — is the calibrated loss curve live and affecting colony counts?
- [03-feed-shortfall.md](03-feed-shortfall.md) — does running out of feed actually kill or weaken colonies?
- [04-queen-failure.md](04-queen-failure.md) — does `manage_bees requeen` recover a failed queen?
- [05-varroa-carryover.md](05-varroa-carryover.md) — does mite pressure compound overwinter losses?
- [06-spring-build.md](06-spring-build.md) — do surviving colonies drive honey flow, splits and pollination in spring?
- [07-profit.md](07-profit.md) — does a fixed-seed year reward overwintering and punish neglect?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes.
- [verification.md](verification.md) — symbol anchors, tests run, probe transcripts.

## Method

- Read the required design docs first: `README.md`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md`, plus the supporting non-test `lat.md` docs.
- Traced every cited symbol through `src/` (tool registries, dispatcher routes, engine ticks, state invariants).
- Ran fixed-seed, apiary-only probes (seed `1`) that invoke real tool handlers and the real `createApiarySystem` tick, so the state transitions are the same ones the full runner uses; the full 16-system tick was timed at ~2 s per tick, so the probes isolated the apiary system rather than paying ~50 minutes per scenario.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`. Prior and probes folders (if present) were left untouched; no such folders exist in this directory.

## Overall operational verdict

| Stage | Status |
|---|---|
| 1. Orientation | Works, with a queen-checkpoint observability gap |
| 2. Winter survival curve | Live and consequential; `apiaryWinterSurvivors` is advisory text only |
| 3. Feed shortfall | Live; day-60/day-365 deficit settlement weakens/kills colonies |
| 4. Queen failure | Live; requeening recovers; next checkpoint not surfaced |
| 5. Varroa carryover | Live and compounding; treatment blocked by residual honey |
| 6. Spring build | Live over multi-year runs; honey sale and pollination revenue blocked |
| 7. Profit | Overwintering is rewarded, but honey revenue path is unreachable |
