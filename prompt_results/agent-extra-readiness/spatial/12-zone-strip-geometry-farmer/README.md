# README — zone-strip-geometry farmer

Scope: one narrow systems lens — **does uneven zone acreage map to proportional cell strips with correct headland exclusion and zero-row neutrality?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PARTIAL — geometry is correct, but a squeezed zero-row zone is not neutral for the live reader.**

`zoneStripsForField` apportions full-width row strips by acreage with largest-remainder rounding and leaves tail rows as headland; a 70/30 field gave 70/30 rows and a 40/40-of-100 field left 20 headland rows. However `zoneMean([])` throws, and `get_grid_status` calls `cachedZoneMean` for every zone — so a tiny zone can break grid observability entirely, while the Night rollup stays neutral via `qDayRollup`.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` helper probe (`/tmp/opencode/probe-b21/probeA.ts`, `probeGridTool.ts`), tests.
- `[ARTIFACT]` — checked-in test.

## Stage documents

1. [Orientation](01-orientation.md) — acres/geometry/strip ranges visible to the agent.
2. [Proportional mapping](02-proportional-mapping.md) — 70/30 row shares.
3. [Last-zone remainder](03-last-zone-remainder.md) — largest-remainder, not "last takes all".
4. [Headland exclusion](04-headland-exclusion.md) — tail rows never double-counted.
5. [Zero-row neutrality](05-zero-row-neutrality.md) — `qDayRollup` neutral, `zoneMean` throws (High finding).
6. [Cell addressing](06-cell-addressing.md) — `row*cols+col` and layer hashing.
7. [Live caller](07-live-caller.md) — `closeNightChunks` and the zone index cache.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observability gap.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 1 Medium, 3 Low.

## Pass items for the lens

- Proportional mapping, largest-remainder tail, headland exclusion and exact `row*cols+col` indexing all verified by probe. `[RUNTIME]`
- `bun test tests/unit/engine/crop-zones.test.ts` → 12 pass / 0 fail; `grid-tick-wiring.test.ts` → 17 pass / 0 fail. `[RUNTIME][ARTIFACT]`

## Probe command

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeA.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.
