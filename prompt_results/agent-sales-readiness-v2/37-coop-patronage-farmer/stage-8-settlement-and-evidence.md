# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing, or is the mechanic cosmetic?

## Design intent

lat.md/validity-evidence#Baselines: the reference year is the committed proof of settlement.

## Source-verified evidence

- `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 with profit −20,105,289 / −26,548,381 / −13,077,812 cents and 12 mechanic scenarios; none is a co-op scenario.
- `src/farmbench/runner/scripted.ts` never calls a co-op tool; the co-op chain is source-verified only (`transfers-night.ts:67-135`, `community.ts:593-669`, `coop-system.ts:277-470`).
- Fixed-seed probe was attempted and blocked by mount EIO (see Probe note in README); no runtime result is claimed.

## Verdict

GAP — mechanics are real in code, but no committed seed-1 artifact exercises a co-op season.

## Finding (MEDIUM)

No reference-year scenario drives join/deliver/patronage/call/failure, so agentic reachability of this tech tree has no executable evidence.

**Evidence:** scripted-year-baseline.json mechanicScenarios; scripted.ts (no co-op tool calls)

**Fix:** Add a `coop_patronage_season` scenario to `scripted.ts` and the baseline that joins, books and delivers a lot, advances to day 365, pays a call and records a failure; assert the `coop_equity`/`cash` deltas.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
