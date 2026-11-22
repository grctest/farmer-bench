# Seasonal-predation farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — read the seasonal predator bands, guard a herd against fox raids and wildlife introductions, keep barn hygiene and night shelter in place, and profit from suppressed nightly losses — can run a full 365-day season through FarmBench's public tool surface. The persona reads the calendar and seasonal bands, installs priced controls, runs hygiene rounds, chooses disposal, and tracks predation/disease losses. It does not run breeding/genetics, ration formulation, or marketing; predation management is the whole edge.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/livestock]], [[lat.md/livestock-systems#Predation and barn hygiene]], [[lat.md/community-welfare#Housing and pasture]], [[lat.md/events-markets#Events]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-catalog#Field and animals]], [[lat.md/simulation#Tick ordering]], [[lat.md/tools#Observations]], [[lat.md/agent-readiness]], [[lat.md/validity-evidence#Baselines]]) plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations, and traced callers across `src/` and `tests/`: dispatcher tool registration, nightly domain passes, the herd tick, event staging, observation, and settlement.
- Intended fixed-seed (`--seed 1`) dispatcher and short seeded driver probes could **not** run: this environment injects `EIO reading "/workspace/farmer-bench/src/..."` and `EIO ... scandir` failures on many `src/**` files for every available `bun` binary (`node_modules/.bin/bun` 1.3.14, `/workspace/.tools/bun` and `/home/opencode/bun` 1.4.4); `bun` is not on `PATH`. No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); runtime unreproducibility is recorded in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Not agent-ready as a perceivable, profitable strategy — but the nightly settlement itself is live.** Unlike a dead-code seam, the predation loop really does mutate state: `manage_predation` registers herds, installs priced controls, runs hygiene rounds and picks disposal; `advancePredationNight` runs on every Night tick (`labor-system.ts:552`, `:598`, `:943`) and applies bounded kill/injury head loss, health and movement-ledger entries with notices; the hygiene/carcass multiplier really feeds `advanceHerdDisease` (`livestock-tick.ts:496`); and `fox_raid` / `wildlife` / `livestock_disease` catalog event flags are genuinely wired into `createLivestockSystem` (`livestock.ts:311-325`).

What breaks the loop for an agent: the seasonal band (`PREDATOR_PROFILES`, `predationRisk`) is **unobservable** — `predationRisk` has no caller outside the night draw and no tool surfaces risk; the legacy fox-raid **head-loss gate is unreachable** from the public tool surface because no tool ever writes `herd.housing = 'range'`; the predation→disease link is ~1%/year and its disposal mapping is inverted/uncalibrated; alerts carry no `enablingTool` and notices are unmapped; hygiene recency is written but never read; and a fixed-seed 365-day reference year is unprofitable on all three seeds (seed 1: −$56,345.94). Guarding cannot move NAV enough to clear a floor, and no predation scenario or driver publishes a score.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Calendar/season and housing guide read; no predator-band, herd-predation or hygiene view. |
| 2. Seasonal risk | [stage-2-seasonal-risk.md](stage-2-seasonal-risk.md) | `PREDATOR_PROFILES` bands are live inside `predationRisk` but never surfaced; agent is blind to risk. |
| 3. Introductions | [stage-3-introductions.md](stage-3-introductions.md) | Event flags wired; fox head-loss gate unreachable; disease multiplier negligible and inverted. |
| 4. Housing and hygiene | [stage-4-housing-and-hygiene.md](stage-4-housing-and-hygiene.md) | `manage_predation` register/install/hygiene/dispose really mutate state with full schema; economics uncalibrated. |
| 5. Nightly losses | [stage-5-nightly-losses.md](stage-5-nightly-losses.md) | `advancePredationNight` settles real head/health/ledger loss nightly; disease introduction ~1%/year. |
| 6. Observation | [stage-6-observation.md](stage-6-observation.md) | Kill/bedding/pest alerts fire but carry no enabling tool; no risk band view; notices unmapped. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | All fixed seeds lose ~$49k–$56k; no predation driver; guarding cannot clear a profitability floor. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]). Night is non-interactive; the predation night pass runs through `runNightDomainPasses` in both the hired-labour (`labor-system.ts:943`) and owner-only (`:598`) paths.
- The canonical `standard` opening is a single 60-head layer herd `H-001` with no `predation` seam and no `housing` field (`src/farmbench/engine/scenario.ts:113-126`); `HerdState.housing` is explicitly `confined | range` with confined default (`src/farmbench/engine/state/herd-state.ts:158-161`). The predation seam is opt-in via `registerPredation` (free, `predation.ts:161-194`).
- `manage_predation` is registered once (`src/farmbench/tools/registry/predation.ts:20-127`, spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:160`) and its generated provider-facing schema fully exposes `action`, `herdId`/`herd_id`, `controlId`/`control_id`, `permit`, `method` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.manage_predation`; [[lat.md/tool-domains#Schema fallbacks]]). This is **not** an `action`-only status tool.
- Predation randomness is stream-isolated on the dedicated `'predation'` stream (`src/farmbench/core/rng.ts:80`; [[lat.md/simulation#Determinism]]), addressed by seed/day/phase/entity so night draws replay deterministically.
- Two independent loss systems coexist: (a) the optional per-herd predation seam (`predation.ts`) and (b) the legacy event-driven fox/wildlife/disease flags in `createLivestockSystem` (`livestock.ts:297-469`) applied in `advanceHerdForTick` (`livestock-tick.ts:280-345`). [[lat.md/livestock-systems#Predation and barn hygiene]] describes the former as if fully live; the latter is only partly reachable (see F-02).
- `assertPredationState` validates event/control caps and vocabularies on every tick (`src/farmbench/engine/state/invariants-livestock.ts:179-205`; [[lat.md/invariants#Livestock and community]]).
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor is enforced.
- Scope guardrails honoured: home life, succession, heat/cold rations, breeding/genetics and marketing were not audited except where a predation decision changes them.
