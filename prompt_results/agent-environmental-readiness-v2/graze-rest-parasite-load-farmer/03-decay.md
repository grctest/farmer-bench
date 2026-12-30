# Stage 3 — Decay (`PARASITE_DECAY_PER_REST_DAY`)

**Question:** does `PARASITE_DECAY_PER_REST_DAY` lower the load on rest days,
and does a long rest reach a visible floor?

**Evidence classes:** `source-verified` + `runtime-probed`
([probe-decay.seed1.out](probes/probe-decay.seed1.out))

## What works

- `PARASITE_DECAY_PER_REST_DAY = 0.95` and `PARASITE_LOAD_FLOOR = 0.01`
  (`grazing.ts:101,107`); `decayParasiteLoad` (`grazing.ts:115`) gives the
  geometric decay and clamps to the floor without raising a clean paddock.
- `advancePaddocksNight` (`grazing.ts:388`) is the nightly rest clock: an
  **empty** paddock gains one rest day, regrows toward its ceiling, and takes
  one day of geometric parasite decay (line 446–450).
- Live path: the real `livestock` system calls `advancePaddocksNight` at Night
  (`src/farmbench/engine/livestock.ts:452`).
- Runtime (probe-decay): P-1 load `0.35` → nightly `0.2318 → 0.2202 → …`;
  geometric match to `0.95/day` confirmed; floor `0.01` reached at day 64
  (`restDays: 96`) and never undershot (`neverBelowFloor: true`).
- A herd-occupied paddock does not decay: 10 consecutive night ticks on P-1
  held `load 0.35` and `restDays 0` (`occupiedTenNights`). The `occupied`
  early-return in `advancePaddocksNight` (line 411) skips both decay and
  regrowth, which is consistent.

## What is broken for an agent

### 1. Vacating a paddock gifts 7 rest days and 7 decay days instantly (Medium)

`invokeRotatePasture` calls `restHousingPaddock(paddock, state.clock.day)`,
which delegates to `restPaddockGrowth(..., { days: 7, cropYearDay })`
(`tools/registry/housing.ts:203–240`). On the very day the herd leaves, the
vacated paddock jumps `restDays` from 0 to 7 and its load by `0.95^7`:

```json
"vacatedInstantly": { "P1Load": 0.244, "P1Rest": 7, "expectedSevenDayDecay": 0.244418 }
```

(`probe-decay.seed1.out`). The nightly tick then adds one more day on top, so
a single rotation really books 8 days of rest/decay for one calendar day. An
agent rotating every day can therefore clear a paddock without actually
resting it for three weeks, and the 21-day gate can be satisfied seven days
early.

### 2. The floor is visible but the decay curve is not (Low)

`daysToClean` (readout) and `parasiteBand` make the floor visible; the
`PARASITE_LOAD_FLOOR` is only ever "floor" in the readout and never a separate
floor field in engine state. That is fine, but `daysToClean` is computed from a
single-step decay while the actual `rotate_pasture` path applies a 7-day lump —
so `daysToClean` overstates the true time to clean after a rotation.

### 3. A worn-out paddock can sit at floor with no ceil on rest (Low)

After ~64 days of rest the paddock reaches `0.01`; it never gets to an exact
zero. `parasiteBand` returns `clean` once `daysToClean === 0`. That is the
intended floor and the readout reflects it.

## Outcome

**Live.** Rest decay, the floor and the occupancy guard all work and are
observable. The defect is the rotation path's instant 7-day rest/decay gift,
which double-counts against the nightly clock.
