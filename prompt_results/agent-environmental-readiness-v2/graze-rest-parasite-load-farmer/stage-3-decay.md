# Stage 3 — Decay

Rest days lower the load through two live decay helpers; a long rest reaches a visible floor in the housing-shaped path. **Source-verified**.

## Trace

- `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY = 0.95` (`:92`).
- `src/farmbench/engine/grazing.ts#restPaddockGrowth` (`:298-349`) applies `parasiteLoad: Math.max(0, paddock.parasiteLoad * PARASITE_DECAY_PER_REST_DAY ** input.days)` at `:342-345`; `restPaddock` is the backward-compatible alias (`:352`). Rest days accumulate (`:324`) and the forage ceiling recovers past `PADDOCK_REST_DAYS_REQUIRED` (`:325-334`).
- `src/farmbench/engine/housing.ts#extendPaddockRest` (`:534-555`) uses a linear decay `Math.max(0, parasiteLoad - extraDays * 0.05)` (`:543-546`), which reaches exactly 0 after 20 rest days; `housing.restPaddock` aliases it (`:558`).
- Live caller: `src/farmbench/tools/registry/housing.ts#restHousingPaddock` (`:78-110`) rests a paddock 7 days on a rotation move using the richer grazing helper.

## Verdict

**Works, with a nuance.** Exponential grazing decay is floored at 0 but only asymptotically approaches it for finite rest; the housing helper reaches 0 linearly. Both are visible in readouts. The floor itself is not published as a named constant or observation field (minor finding G-F3).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: PARASITE_DECAY_PER_REST_DAY (:92) decays load; floor/days-to-clean unpublished (Low). Open lens-level caveats: Low Decay floor and days-to-clean unpublished (see findings-and-fixes.md).
