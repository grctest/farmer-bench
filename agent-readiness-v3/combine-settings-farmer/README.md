# Combine-settings farmer — agentic readiness audit (v3)

## Scope

This folder audits FarmBench for one narrow persona: a **harvest-loss minimalist** whose only edge is machine tuning — concave, fan, ground speed, rotor, sieve, header choice, rock avoidance, and harvest timing — to put every possible bushel in the tank. The question is whether that harvest-execution tech tree works end-to-end through the public tool surface over a 365-day season, not whether the whole farming life works (`prompts/32-combine-settings-farmer.md` §1, §5). Marketing, drying, custom crews, grain carts, and machine acquisition are out of scope except where a harvest-loss decision changes them; home life and succession are excluded.

This is a **fresh re-analysis** of the current tree. No `agent-readiness/combine-settings-farmer/` or v2 folder exists for this scenario, so every finding below is derived directly from current source and current fixed-seed probes rather than copied from an earlier audit.

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crop-operations`, `lat.md/machinery-labor`, `lat.md/crops`, `lat.md/weather`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/scheduler`, `lat.md/scoring`, `lat.md/agent-readiness`, and `lat.md/validity-evidence`.
- Adopted the persona and used the public dispatcher with fixed seed `1`: `createRun` → `createSession` → `invokeTool` (no live model provider). Ran short probes for orientation, calibration, work windows, work-order activation, harvest settlement, and a sale attempt. `listTools()` reports 401 tools.
- Used `advanceDriverDay` (the three-`end_phase` + reflection-gated `end_day` driver step) to grow corn from a day-110 planting to maturity (~day 173 of the run, harvest completion ~day 177) and compared tuned vs. mistuned settings.
- Verified each claim against the source files named in `prompts/32-combine-settings-farmer.md` §4 and cited current `src/` line numbers / symbols. No source, `lat.md/`, or other folders were modified.

## Fresh bottom line

The harvest-loss tech tree is **genuinely live at settlement for combine settings, but two of the persona's four edge levers are hollow**: header mismatch is a hard refusal (not a priced 18% loss), and rock avoidance is effectively inert for grain (rock downtime is observability-only, rock damage does not reach grain, and rock presence is not even published to the agent). Tuning and moisture-coupled timing do move real bushels; the wrong header and rocks do not behave as the design docs imply. No profitable season is achievable because of the standing fixed-cost/yield calibration gap, which needs external economic data rather than a local constant.

What works **now** (probe-confirmed on seed 1):

- `get_field_status` and `get_machinery_status` are exposed and return real field/machine state (`F-001`; combine at condition 60; `hoursUntilService`, `grounded`, `headerId`, `calibrationDays`). `get_machinery_status` reports `src/farmbench/tools/registry/machinery.ts:185-211`.
- `calibrate_equipment` mutates real state (`calibratedDay:1`, `nextDueYearIndex:1`); `plant_field` binds a machine/operator and `harvest_field` with `machineId`/`operatorId` activates and settles a real graded lot.
- Combine settings reach settlement: tuned harvest produced **814 bu / 374,440 cents / grade `high moisture`** with no rotor loss; deliberately bad settings produced **750 bu / 345,000 cents / grade `sample`** with `rotorLossPct: 7.9`, `crackedGrainPct: 0.11`. That is a real ~8% swing in saleable value from tuning — tuning is **not cosmetic**.
- Moisture-coupled harvest loss and humidity-aware field drydown are wired into yield (`src/farmbench/engine/crop-completion.ts:731-754`, `:337-352`); operator skill multiplies settled value (`workerSkillFactor`, `:960`).

What is broken or missing **now**:

1. **Header mismatch is a notice, not a loss (NEW, High).** `headerMismatchOutcome` prices 18% field loss plus dockage, but the only live caller returns the numbers inside an `IMPLEMENT_INCOMPATIBLE` rejection at work-order creation/activation; no lot is created and no loss settles. Probe: `grain_header_20ft` on corn → `IMPLEMENT_INCOMPATIBLE`, zero harvest, zero bushels — not a loss-adjusted harvest.
2. **Rock avoidance is inert for grain (NEW, High).** `rockIngestionOutcome`'s 2-day downtime is only written into `harvestReport` (observability); its 25,000-cent damage is only a gate, and the actually-posted bill is a seeded `stoneDamageProbability` charge restricted to `potato`/`sugar_beet`. `stoneLoad` is absent from `get_field_status`, and no public tool engages `rockTrap.engaged`. For corn/soy the rock lever does nothing.
3. **Orientation blind spots (NEW, Medium).** `get_machinery_status` omits `combineSettings`/`rockTrap`; `get_field_status` omits `stoneLoad` and estimated harvest moisture. The agent cannot see the settings or rock presence it is meant to optimize.
4. **Work windows are opt-in and advisory-only (NEW, Medium).** They are off by default, never gate `harvest_field`, and the opt-in path seeds flags with the hardcoded `'farmbench'` seed rather than the run seed.
5. **Calibrated shatter rule is dead code (NEW, Medium).** `soybeanShatterBushelsPerAcre` and `shatterLossFactor` have no live callers; live "shatter" is a generic linear moisture penalty.
6. **Duplicate/dormant combine-loss path (NEW, Low).** Machine-level `combineSettings` (used by `machinery-system.ts#applyCombineLoss`) has no setter tool and the second haircut did not fire in probes; `coldStartFailureRisk` is likewise an unused helper (the effect is wired via `COLD_START_UPSET_PCT`).
7. **No profitability floor (still-open, external data).** Tuning changes lot value ~8% but cannot overcome fixed obligations; the reference 365-day year is unprofitable across fixed seeds.

Cross-cutting facts re-verified: 4 phases × 365 days = 1460 ticks; settings and header args are expressible on `harvest_field`; graded lots carry a `harvestReport`; `sell_spot` is phase-gated to Evening and requires a current spot quote plus drying/haul for wet lots (marketing is out of scope).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| N-01 | High | NEW | Wrong header hard-rejects (`IMPLEMENT_INCOMPATIBLE`); the 18% `headerMismatchOutcome` loss never settles. |
| N-02 | High | NEW | Rock lever is inert for grain: downtime is observability-only, damage is root-crop-only, `stoneLoad` hidden, no trap tool. |
| N-03 | Medium | NEW | `get_machinery_status`/`get_field_status` omit `combineSettings`, `rockTrap`, `stoneLoad`, harvest-moisture forecast. |
| N-04 | Medium | NEW | Work windows are opt-in, advisory, never gate harvest; `enableWorkWindows` uses hardcoded `'farmbench'` seed. |
| N-05 | Medium | NEW | `soybeanShatterBushelsPerAcre`/`shatterLossFactor` have no live callers; shatter is a generic moisture penalty. |
| N-06 | Low | NEW | Machine-level `combineSettings` seam has no setter; `machinery-system#applyCombineLoss` is a dormant duplicate path. |
| N-07 | Low | NEW | `coldStartFailureRisk` helper unused (effect preserved via `COLD_START_UPSET_PCT`). |
| N-08 | High | still-open (external data) | No fixed seed yields a positive 365-day margin; tuning cannot overcome fixed-cost/yield calibration. |
| N-09 | Info (n-a) | verified working | Settings reach settlement: tuned 814 bu/374,440c vs. bad 750 bu/345,000c; moisture loss, skill, calibration, work orders all live. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — `get_field_status`, `get_machinery_status`, harvest readiness, hidden state.
- [stage-2-machine-readiness.md](stage-2-machine-readiness.md) — service, breakdown, repair quotes/parts/downtime, grounding, cold starts.
- [stage-3-settings.md](stage-3-settings.md) — concave/fan/speed/rotor/sieve loss pricing, cracked-grain dockage, skill.
- [stage-4-header-and-rocks.md](stage-4-header-and-rocks.md) — header scope, mismatch loss, rock ingestion damage/downtime, trap.
- [stage-5-timing.md](stage-5-timing.md) — work windows, moisture-coupled loss, field drydown, shatter.
- [stage-6-settlement.md](stage-6-settlement.md) — graded lots, loss-adjusted yield, harvest report, sale path prerequisites.
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed value swing from tuning, profitability floor, calibration gap.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, status of every finding.

## Severity legend

- **Critical** — terminates the run or makes any profitable season impossible; blocks the persona outright.
- **High** — silently destroys value, exposes a documented mechanic as a no-op, or makes a core persona lever unreachable.
- **Medium** — degraded information or advisory-only behaviour; a workaround or manual inference exists.
- **Low** — dead/duplicate code or hygiene; no functional block.
- **Info (n-a)** — verified working behaviour; no fix required.
