# 10 — Weather compounding and seasonal legacy

## Scope

Audits repeated and compound weather exposure and next-season legacy: seeded
storm/regime → immediate field/livestock damage → a second hazard on weakened
state → snowballing loss → persisted soil/water/pest/perennial legacy into the
next crop year. Production, equipment and sales are coupling paths only.

## Run identity

| Setting | Value |
|---|---|
| Seed | 1 (repeat 2, 3 specified) |
| Ruleset | standard (realism_v1 where zoned fields / climate regimes matter) |
| Opening scenario | default |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days (730 for multi-season legacy) |

Runtime was **not re-probed**: no minimal fixed-seed public-dispatcher probe was
authorized. All claims are source-derived.

## Evidence classes

- **source-verified** — read in current `src/farmbench/`.
- **committed-artifact** — `lat.md/`, README, CHANGELOG.
- **runtime-probed** — none.
- **historical** — prior `prompt_results/`; not current truth.

## Overall verdict

**Partially functional.**

Verdict: `Partially functional -> Partially functional (unchanged)`.

### Enhancement pass

Re-derived against current source (no runtime re-probe). Counts:
**2 confirmed / 2 corrected / 0 invalidated / 0 new** (W1 and W3 confirmed;
W2 and W4 corrected for a wrong regression day and incomplete scope). The
verdict is unchanged: the deep-compaction carryover still has no settlement
writer and the second season still reuses the first season's day-keyed draws.

- **Technical support: partially functional.** Daily/field weather, compound
  campaigns, frost/hail gates, soil-water flux, tile blowout, burst-pipe stamps,
  pest pressure and perennial legacy are implemented with real callers. The
  deep-compaction carryover is computed for display but has no rollover writer,
  so the published annual persistence never settles.
- **Economic: partially functional.** Grade, stand, pest and perennial losses flow
  into yield/quality and NAV through real callers. Because compaction never
  decays and one prior-fall winterisation is not recognised after rollover, the
  multi-season cost basis is only partly honest.

## Coverage caveats

- Source read only; no harness run, tests, lint, typecheck or `lat check`.
- Field/herd/zone/event ids are seed-derived at runtime and are shown
  symbolically; they are not enumerated here.
- Climate catalog values were not exhaustively read; regime selection was traced
  through `climateRegimeForYear`/`weatherForRunDay`.
- No prior audit output existed for this prompt directory at run time.
