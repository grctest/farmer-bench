# Four-phase-clock farmer — readiness audit index

Scope: one narrow systems lens — **does a crop year advance exactly 1460 ticks in canonical system order through the public tool surface, and is the four-phase clock live, observable and correct?** The audit adopts the persona of an agent playing a 365-day season with `--seed 1`, counts phase boundaries, reconciles them against `PHASE_WINDOWS`, traces the dispatcher → facade → `runTick` → commit chain, and checks comparability between two seed-1 years. It does **not** audit broad profitability, nutrient/market tech trees, home life, or succession. No live model provider is invoked.

No Critical defect was found in the 1460-tick commit core: 365 × 4 canonical phase commits, exact tick closure at `yearIndex=1, day=1, morning, ticks=1460`, and bit-identical seed-1 replay all verified. The defects below are in the guarantees *around* that core: horizon enforcement, the published tick-base constant, and observability of the fourth phase.

## Probe setup

Environment for every command below:

```sh
export PATH="/workspace/.tools:$PATH"                       # default bun is broken
export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-01 # unique probe dir
```

`bun run farmbench smoke --seed 1` passed first (`phasesAdvanced: 4`, `finalClock: {day:2, phase:'morning', ticks:4}`, `stateHash: e4f7b0d0…`), confirming repaired `node_modules`. All probes are provider-free. No probe failed to parse from an external edit, so no tree mirror was needed; all results are from the live tree. Probe scripts are kept in [`probes/`](probes/) and are small.

| Probe | Command | Observed result |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | exit 0; 4 phases → day 2 morning, ticks 4 |
| No-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 8a648f9901…`, `navCents: 19359296` |
| Scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | `ticks: 1460`, `finalHash: b5ec822f7f…`, `navCents: 21374167`, `soldCropLots: 1` |
| Orientation/constants | `bun …/probes/probe-orientation.ts` | `TICKS_PER_CROP_YEAR: 1460`; observation has `tick/day/phase/yearIndex/date`; clock tools = `advance_one_day, end_phase, end_day, reflect`; evening round budget closed after 4 reads; short trace ticks `0,1,2,4,5,6,8,…` (increments 1,1,2) |
| Full-year commit trace | `bun …/probes/probe-full-year.ts` | 1824 commits = 365×morning/afternoon/evening/night + 364 reflection; 364 duplicate tick ids; final `{yearIndex:1, day:1, phase:'morning', ticks:1460}`; two seed-1 runs identical (`commitTracesIdentical:true`, `finalHashesIdentical:true`, hash `8a648f99…`); 1095 `end_phase` + 364 reflection `end_day` calls |
| Sleep fidelity | `bun …/probes/probe-sleep-commits.ts` | 5-day sleep → 20 phase commits, `final day 6 morning ticks 20`, `simulatedDays:5`, `reflectionsSkipped:5`; phase-commit trace **identical** to single-step; 0 reflection commits in sleep vs 4 in single-step; mid-day 3-day sleep → 12 commits; horizon clamp 10 → 2 days |
| Horizon bypass | `bun …/probes/probe-horizon.ts` | `horizonEndAbsoluteDay: 2` (day 3); 14 `end_phase`/`end_day` calls all `OK`; final `ticks: 14, day: 4`, `exceededHorizon: true` |
| Schema/prompt surface | `bun …/probes/probe-schema.ts` | `end_phase` schema contains `wake_in_days`, `interrupt`, `reflect`; generated prompt contains `end_phase`, `end_day`, `night` but **not** `wake_in_days` |

## Stage documents

1. [Orientation](01-orientation.md) — what tick/phase/crop-year state an agent can see before advancing time.
2. [Tick base](02-tick-base.md) — is `TICKS_PER_CROP_YEAR` the value the engine steps by?
3. [Phase windows](03-phase-windows.md) — are `PHASE_WINDOWS` boundaries enforced at the documented tick?
4. [Canonical order](04-canonical-order.md) — is `CANONICAL_SYSTEM_ORDER` the order systems really run in?
5. [Phase commit](05-phase-commit.md) — does each boundary settle its work exactly once?
6. [Multi-day sleep](06-multi-day-sleep.md) — does a cross-day advance still trigger every intervening commit?
7. [Comparability](07-comparability.md) — do two `--seed 1` years produce identical tick/phase traces?
8. [Evidence and settlement](08-evidence-and-settlement.md) — is 1460 canonical ticks observable evidence, or cosmetic?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `end_phase`/`end_day`/`advance_one_day` ignore `horizonEndAbsoluteDay`; the probe advanced past a declared day-3 horizon to tick 14 with every call returning `OK`.
2. **High** — `TICKS_PER_CROP_YEAR` has no live caller; the no-op driver hardcodes `years * 1460`, so the published tick base is decorative.
3. **Medium** — `night` is committed 365 times per year but is never observable through the tool/observation surface; the documented `PHASE_NOT_ALLOWED` night gate is unreachable in normal play.

## Documentation grounding

Design intent read: **all non-test `lat.md/*.md` files plus root `README.md`** (`plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors:

- `lat.md/core-primitives.md#Calendar` — tick/crop-year base units and conversions.
- `lat.md/simulation.md#Phase clock`, `#Tick ordering`, `#Sleep and multi-day advance`, `#Absolute day and horizons`.
- `lat.md/architecture.md#Rulesets and comparability`, `#Run lifecycle`.
- `lat.md/glossary.md#Simulation terms` — "a tick advances one phase; a day has four phases; a crop year has 365 days."
- `lat.md/tools.md#Agent tools`, `#Observations`; `lat.md/tool-plumbing.md#System tool groups`; `lat.md/tool-domains.md#Schema fallbacks`.
- `lat.md/runner-internals.md#Phase advancement module`, `#Phase control and reflection`, `#Concurrency and commit helpers`.
- `lat.md/design-decisions.md#Comparability contracts`, `#Hash order`; `lat.md/invariants.md#Invariant hub`.
- `lat.md/providers.md#Prompt module`; `lat.md/runner-scripts.md#Scripted farm driver`; `lat.md/validity-evidence.md#Baselines`.
