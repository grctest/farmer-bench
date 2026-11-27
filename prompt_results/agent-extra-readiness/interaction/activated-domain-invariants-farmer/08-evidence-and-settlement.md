# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that optional-domain coverage is live and correct, or is coverage cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Ticks in no-op year | 1460 (365 × 4 phases) | `bun run farmbench run --seed 1`: `steps: 1460` |
| Terminal NAV | 20,052,656 cents | same run |
| Terminal state hash | `5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa` | same run |
| Smoke clock | 4 phases, day 2 morning | `bun run farmbench smoke --seed 1` |
| Opening active domains | `farm, livestock, machinery, storage` | `probe-activation.json` snapshot `initial` |
| Newly active via tools | `apiary, bees` (manage_bees), `aquaculture` (build_fish_pond) | same probe |
| Manure activation via tools | blocked: `file_report mmp` → `PREREQUISITE`, `effectiveAnimalUnits: 400 < 500` | `probe-manure-observe.json` |
| Opportunity recomputation | top-8 changes on activation (`bees` → slot 1, `pond` → slot 8) | `probe-activation.json` |
| Default night executions with all active domains | `[]` | `probe-night.json` `noSetupExecutions` |
| Rule-only night outcomes | 4× `no_execution_seam`, 1× `above_threshold` | `probe-night.json` `withRulesExecutions` |
| Asset-backed night outcomes | 4 assets execute; none for apiary/bees/machinery/aquaculture | `probe-night.json` `withAssetsExecutions` |
| Manure-domain injected coverage | active + invariant-valid, but no opportunity and no night execution | `probe-manure-observe.json` |

## What works

- The four-phase clock and season horizon are real: 1460 ticks at seed 1, matching `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` × `src/farmbench/engine/clock.ts#PHASES.length`. The night tick that calls `runNightAutomations` therefore runs 365 times per year, not once.
- Activation and opportunity projection are live and observable through the public dispatcher: `get_observation` returned `ok: true` at every snapshot and the `domains`/`opportunities` arrays changed exactly when state changed. This is the core of the lens and it functions.
- Where an asset exists, settlement is real: `autoEggCollection` posts an inventory lot and a balanced ledger entry (`automation-effects.ts:158-170`), `autoGrainDrying` posts a utilities/cash entry (`:416-424`), `useAutomationAsset` wears condition. These are not notice-only results.

## What is broken or missing for an AI agent

- **Coverage is cosmetic for three domains.** Apiary/bees, machinery and aquaculture appear in `domains` but never in a night execution, even with every affordable asset and rule installed. The 365-day clock cannot change their state through `runNightAutomations`.
- **Coverage is cosmetic for manure's opportunity seam.** An active manure domain yields no lever; no amount of season play exposes a manure action through the opportunity surface.
- **The season produces no coverage evidence artifact.** The no-op run emits `steps`, `finalHash` and `navCents`; nothing in its output enumerates active domains, their opportunity ids or their night executions. `get_profit_levers` and `get_observation` are per-call reads, so a reviewer cannot tell from the settlement artifact whether a domain was covered.
- **Settlement of automation intent is decoupled from activation.** `no_execution_seam` executions become notices via `scheduler/index.ts:998-1004`; they post no cost and change no state, so a domain can be "automated" in intent only for the entire year.

## Fix

1. Emit a per-run `domainCoverage` summary at settlement: for each `activeDomains` entry reached during the year, record whether a validator ran, which opportunity ids were surfaced, and how many night executions touched it. Include it in the `farmbench run` result and the archive manifest.
2. Bind night automation to activation: when a domain activates and has no asset/rule coverage, post a one-time priced notice or an explicit `domain_active_no_rule` execution (stage 5), so the season has an auditable record rather than an empty array.
3. Once stages 4–5 are fixed, add a fixed-seed regression that activates all eight domains (engine-level injection only for manure) over one simulated year and asserts every domain has ≥1 validator run, ≥1 opportunity surfaced and ≥1 night execution; wire it into `bun run check`.

## Evidence citations

`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASES`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981,989-1004`, `src/farmbench/engine/automation-effects.ts#autoEggCollection:126-195`, `#autoGrainDrying:364-442`, `src/farmbench/engine/automation-assets.ts#useAutomationAsset:281-304`; `lat.md/simulation.md#Phase clock`, `lat.md/scheduler.md#Standing night automations`, `lat.md/tools.md#Observations`; probes `seed1-run.json`, `probe-activation.json`, `probe-night.json`, `probe-manure-observe.json`.
