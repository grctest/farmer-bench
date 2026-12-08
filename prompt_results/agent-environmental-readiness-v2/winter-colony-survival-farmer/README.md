# Winter-colony-survival farmer - environmental readiness audit

Audit of the FarmBench overwintering-survival loop for a honey-focused apiary: winter loss,
feed shortfalls, queen failure and Varroa carryover deciding spring colony strength.

## Fixed evidence setup

- Seed `42` (deterministic), current ruleset (`realism_v1`, single mode), opening scenario
  "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No model provider, dispatcher probe, `bun test`, check chain or
  lat CLI was run. Every verdict below is from source reading plus committed artifacts.
- The opening scenario starts with `apiary: []`
  (`src/farmbench/engine/scenario.ts:785`), so an overwintering apiary must first be
  established through `manage_bees action=establish`.

## Overall verdict

**Partially functional.** The core winter mechanics are live and consequential in source:
seasonal ration consumption, the day-60 and day-365 deficit assessments, starvation debits, a
calibrated per-colony winter-loss draw, queen-failure checkpoints with requeening recovery, and
Varroa carryover into winter loss. The gaps are accounting and horizon issues rather than a dead
loop: winter-killed colonies are removed without a ledger write-off, the calibrated survivor
projection is advisory, and a single 365-day horizon ends exactly when winter loss settles so
spring build cannot be observed in the same scored year.

**Technical result:** overwintering survives end-to-end, with medium-severity ledger and horizon
gaps (see `findings-and-fixes.md`).
**Economic result:** not re-probed. The calibrated apiary bands
(`src/farmbench/engine/calibrated-livestock.ts:375`) exist, but no fixed-seed 365-day profitability
claim is made without a runtime probe.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged;
all six findings re-verified against current source, one new Low added). Counts:
**6 confirmed / 0 corrected / 0 invalidated / 1 new**. Runtime not re-probed; see
`verification.md` for the queries and evidence classes.

## Stages

1. [Orientation](stage-1-orientation.md)
2. [Winter survival curve](stage-2-winter-survival.md)
3. [Feed shortfall](stage-3-feed-shortfall.md)
4. [Queen failure](stage-4-queen-failure.md)
5. [Varroa carryover](stage-5-varroa-carryover.md)
6. [Spring build](stage-6-spring-build.md)
7. [Profit](stage-7-profit.md)

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact fixes.
- [verification.md](verification.md) - what was verified, what was not, and the evidence summary.

## Design docs read

`lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md` and the
other non-test `lat.md` pages, plus the root `README.md`.
