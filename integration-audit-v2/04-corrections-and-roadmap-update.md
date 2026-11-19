# 04 — Corrections and updated roadmap

## Corrections to v1

### F-04: corrected, downgraded High → Medium

V1 claimed reflection "steals the morning's rounds". Re-trace shows:

- Entering reflection resets budgets: `runner/dispatcher.ts:562-564` (`roundsUsed = 0; reflectionRoundsUsed = 0`).
- Leaving reflection via `end_day` resets again: `:884-909`.
- Morning therefore keeps its full 5-round budget (`engine/clock.ts:20-49`; `MAX_REFLECTION_ROUNDS = 3` at `:51-52`).

The surviving defect (new F-13): the provider loop never iterates reflection (`providers/session.ts:473-489`; zero `reflect` references in `session.ts`), so the next morning's prompt reads "morning" while the dispatcher enforces reflection-only tools (`runner/dispatcher.ts:113-122,379-389`). The model must spend its first turn(s) calling `end_day`/`reflect` with no prompt explanation. Fix as in F-13, not as in v1 F-04. The v1 acceptance test ("day N+1 still has 5 morning rounds") already passes; replace it with: "the first prompt of a reflection morning names the reflection state and the restricted tool set".

### D-01: confirmed, widened

V1 described only the `changed=true` branch. The `changed=false` branch also returns bare `state` (`engine/delegation.ts:247`), discarding `advanceStandingDuties` output whenever tasks exist at all. Fix unchanged (`return changed ? {...seeded, taskAssignments: advanced} : seeded`), but the test must cover both branches: overdue task present AND no overdue task.

### F-05: location corrected

The prerequisite gate is in `runner/dispatcher.ts:796-812` (`invokeToolCore`), not `invoke-guards.ts` (which holds only the bankruptcy guard). Substance unchanged.

### C-01 count: 264, not a different number

`scripts/unused-exports-baseline.json` parses to exactly 264 entries (266 lines incl. brackets). V1's "264" is correct.

## What v1 got right (no change)

F-01, F-02, F-03, F-06–F-10; D-02–D-09; P-01–P-09; C-02–C-11 — all re-verified against current lines in `01-verification.md`. No v1 finding was refuted.

## Updated fix order (v1 roadmap + v2 additions)

**P0 (unchanged):** F-01, F-02, D-01 (both branches), D-02, D-03, F-05, F-06, F-09 + F-11 (zone advance — blocks the realism profit path as fundamentally as the contract fixes block the standard path).

**P1:** F-13 (reflection prompt), F-12/P-12 (illness wiring + absence in cash projection), P-10 (perennial horizon warning), P-11 (zone profitability test), P-03, P-05, P-06, P-08, D-06/D-08/D-04/D-05/D-07/D-09, F-10, F-07/F-08.

**P2:** F-14 (dedup math), F-15 (elevator discount doc fix), P-13 (care readouts), C-01 triage (now including `advanceZoneTick` callers, illness transitions, and the duplicate-export sets as explicit triage rows), C-02/C-04/C-11 doc alignment, P-01/P-04 README alignment.

## P0 exit criteria (amended)

A scripted-provider 365-day `farmbench season` run on **both** rulesets must: call core mutation tools successfully; clear a reflection morning with a correctly labeled prompt and full morning budget after `end_day`; delegate and verify a task with standing duties intact; advance a planted zone stand over N days (realism only); and end solvent with terminal NAV > opening NAV on standard.

## Lat.md docs each fix must update

- F-11/P-11: `[[spatial-realism]]`, `[[crops]]`, `[[precision-agronomy]]`.
- F-12/P-12: `[[community-welfare]]`, `[[state-seams]]`, `[[finance]]`.
- F-13: `[[providers]]`, `[[tools]]`, `[[agent-memory]]`, `[[runner-internals]]`.
- F-14/F-15: `[[marketing-channels]]`, `[[livestock-systems]]`, `[[engine-support]]`.
- P-10: `[[crops]]`, `[[scoring]]`, `[[season-workflows]]`.
- P-13: `[[community-welfare]]`, `[[livestock]]`, `[[tool-plumbing]]`.

## Verification commands (Bun environment)

```sh
bun run check
bun run farmbench catalog check
bun run farmbench smoke --seed 1
bun run farmbench run --driver scripted_farm_year --seed 1
bun run farmbench season --provider scripted --model <canonical> --days 365 --seed 1
lat check
```
