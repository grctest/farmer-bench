# 07 — Long-season check

**Question:** does a fixed-seed season keep state decoupled from catalog edits throughout?

**Evidence class:** `runtime-probed` (`seed 1`, short horizon) + `committed-reference` (year-scale).

## Short-horizon probe (live)

Fixed seed `1`, through the public tool dispatcher:

```
bun /tmp/catprobe/probe5.ts   # 11 end_phase + 3 end_day -> day 4 evening
```

| Point | `sharedCatalogReferences(state, catalog)` | Notes |
|---|---|---|
| opening (`createRun`, seed 1) | 0 | |
| after `buy_livestock` (catalog EPD copy) | 0 | detach path |
| after 4 phases (day 2) | 0 | |
| after 11 phases (day 4 evening) | 0 | |
| observation payload | 0 | definitions separate |
| after JSON reload | 0 | |
| against an edited catalog | 0 | state still independent |

Operational note observed in the probe: after the morning phase of a new day the
session enters a reflection phase and `end_phase` is refused with
`PHASE_NOT_ALLOWED {phase: "reflection"}` until `end_day` is called
(`dispatcher.ts` reflection gate; the scripted loop handles it at
`src/farmbench/runner/scripted-day-loop.ts`). Not a catalog-reference defect, but
it shapes how a scripted farmer must drive a season.

## Year-scale evidence (committed, not rerun live)

A full 365-day dispatcher year was **not** rerun in this environment (~10 s+ per
simulated day, so a year is impractical). Committed seed-1 artifacts carry the
year-scale claim:

- `docs/reference/scripted-year-baseline.json`, `driver: scripted_farm_year`,
  `days: 365`, `seeds: ["1","2","3"]`. Seed 1 row: `outcome: completed`,
  `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`,
  `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
  `profitCents: -23045970`, `harvestedCropLots: 0`.
- `docs/reference/consequence-wheat-730d-baseline.json`: 730-day winter-wheat
  consequence baseline for the same driver, with an explicit boundary contract
  ("no diff except the clock advance", zero new lots / postings / cash movement).
- `scripts/check-reference-year.ts` recomputes the attempts from the current
  driver and fails on drift, which implicitly binds the artifact to the current
  catalog — but the artifact itself contains no catalog hash (finding below).

## Finding (recorded, medium): the published year artifact is not bound to a catalog hash

`docs/reference/scripted-year-baseline.json` has keys `kind, schemaVersion,
driver, ruleset, days, allFields, years, seeds, attempts, scenarioSeed,
mechanicScenarios, mechanicBands, lensCounterfactuals` — no `catalogHash`.
`scripts/reference-year.ts` never writes `bundle.hash` and
`scripts/reference-year-common.ts` never validates one.

So the year-scale claim "the seed-1 year is unaffected by catalog edits" can only
be tied to "whatever the catalog is today" by re-running the checker; a
published artifact cannot be audited against the bundle it was produced with.
Fix in `findings-and-fixes.md` (F-1).

## What works

- Decoupling holds across the live probe window and is structurally guaranteed:
  state holds ids/scalars; both reopen seams pin the catalog hash; the guard
  rejects identity and shallow-copy leaks at every commit.

## What is missing / notes

- The year-scale statement rests on committed artifacts, not a live 365-day
  rerun (limitation recorded in `verification.md`).
- The seed-1 year baseline reports `harvestedCropLots: 0` — the scripted driver
  is a no-op farmer, so the year scale is a stability check, not a profitability
  check (out of this lens).

## Status

- Runtime probe: performed (seed 1, short horizon)
- Committed year artifact: cited (no catalog hash recorded)
- Outcome: **decoupling holds; year-scale provenance gap recorded**
