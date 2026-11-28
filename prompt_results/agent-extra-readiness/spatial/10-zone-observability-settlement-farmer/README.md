# README — zone-observability-settlement farmer

Scope: one narrow systems lens — **do zonal crop lifecycle and per-zone settlement settle each planted zone exactly once under realism?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PASS on mutation/settlement; PARTIAL on durable observability.**

Fanout planners enumerate target zones, `plantZone`/`advanceAllZones`/`harvestZone` are live, and `applyZoneCompletion` is idempotent — but only when the caller stamps the commit bit; the helper itself leaves `void commitZone`. The mixed-field skipped-zone notice is a transient tool-result field, not durable state.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` helper probe (`/tmp/opencode/probe-b21/probeB.ts`) and named tests.
- `[ARTIFACT]` — checked-in test.

## Stage documents

1. [Orientation](01-orientation.md) — zones visible only via a dedicated read tool.
2. [Plan fanout](02-plan-fanout.md) — `planPlantFanout` / `planHarvestFanout`.
3. [Mixed-field notice](03-mixed-field-notice.md) — skips surfaced transiently.
4. [Plant](04-plant.md) — `plantZone` per zone.
5. [Advance](05-advance.md) — `advanceAllZones` once per tick.
6. [Harvest](06-harvest.md) — `harvestZone` per zone.
7. [Settlement](07-settlement.md) — `applyZoneCompletion` idempotency seam.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what is durable.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 3 Medium, 2 Low.

## Re-verified / now-fixed since the stale audit

- No silent settlement defect was found in the shipped scheduler: `scheduler/index.ts:980-987` calls `applyZoneCompletion` then `commitZone`, so the production path settles exactly once. `[SOURCE][RUNTIME]`
- `advanceAllZones` has a live caller: `src/farmbench/engine/agronomy.ts:1570` for fields with zone stands. `[SOURCE]`
- `bun test tests/unit/engine/crop-zones.test.ts` → 12 pass / 0 fail. `[RUNTIME][ARTIFACT]`

## Probe command

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeB.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.
