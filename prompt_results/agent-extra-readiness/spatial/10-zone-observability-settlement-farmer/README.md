# Zone-observability-settlement farmer — agent-readiness audit (re-run)

**Lens:** zonal crop lifecycle and per-zone settlement settle each planted zone exactly once under
`realism_v1`. **Persona:** an AI agent running a full 365-day season through the public tool
surface, planting/harvesting a multi-zone field and driving the named zone helpers, comparing
per-zone crop state and notices before/after.

**Verdict: READY-WITH-GAPS.** The end-to-end loop is live: whole-field verbs fan out over every
zone with explicit per-zone outcome lines (`zone-fanout.ts#planPlantFanout/#planHarvestFanout`),
the agronomy tick advances each planted zone once per phase
(`crop-zones.ts#advanceAllZones` ← `agronomy.ts:2124`), and per-zone harvest settlement is
idempotent by construction (`scheduler/zone-commit.ts#applyZoneCompletion` + `commitZone` bit
+ `applyZoneDECommit` stand guards). Two observability seams remain: the mixed-field skip notice
lives only in the immediate tool result and never reaches `state.notices`/`get_observation`, and
`get_zone_detail` reports the *whole-field* stand stage and fabricates cell membership instead of
the zone's own stand.

## Evidence discipline

- **source-verified** = read in the current checkout (all findings below); live caller chains are
  given for every cited symbol.
- **committed-artifact** = a committed test/doc was read for existence only.
- **historical** = CHANGELOG/lat.md past change or the prior report in this folder.
- **Runtime behavior was NOT re-probed.** The operator forbids test commands, so no fixed-seed
  `--seed 1` dispatcher/script probe was executed this run. Findings rest on current file/symbol
  evidence and live-caller chains, not runtime observation. No live model provider was invoked.
  The prior report's findings were treated as historical leads and re-derived from current source.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Per-zone crop state is exposed by `get_observation`, but `get_zone_detail` shows field-level stage and fake cells. |
| 2 | Plan fanout | [02-plan-fanout.md](02-plan-fanout.md) | Whole-field scope enumerates all zones once; explicit scope is caller-limited by design. |
| 3 | Mixed-field notice | [03-mixed-field-notice.md](03-mixed-field-notice.md) | Skips are head-lined at call time but the notice is not persisted. |
| 4 | Plant | [04-plant.md](04-plant.md) | One planted stand per zone via the D/E commit; raw `TypeError` seam in the helper. |
| 5 | Advance | [05-advance.md](05-advance.md) | `advanceAllZones` maps every zone once per phase at `gddScale 0.25`. |
| 6 | Harvest | [06-harvest.md](06-harvest.md) | One zone-unique lot per harvested zone; skip zones are not booked. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Commit bit + stand guards make completion idempotent and exactly-once. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Exactly-once holds statically; skip observability is the gap. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes.

## Docs read (non-test lat.md + root README)

`spatial-realism.md`, `engine-support.md`, `crops.md`, `architecture.md`, `simulation.md`,
`scheduler.md`, `season-workflows.md`, `spatial-internals.md`, `precision-agronomy.md`,
`crop-operations.md`, `invariants.md`, `tools.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `api-barrels.md`, `public-api.md`, `error-model.md`, `state-model.md`,
`state-seams.md`, `design-decisions.md`, plus root `README.md`. (`plans/`, `lat.md/tests/**`,
`lat.md/.cache/**` were not read.)

## Out of scope (per prompt guardrails)

Zone alert paging (`observability/08`) and zone commit composition (`operations/06`) are not
audited as separate concerns; zones/VRA are treated as always on, not optional. Farmer home life,
succession and post-death planning are excluded.

## Resolved since prior audit

- The prior "no committed end-to-end multi-zone flow test" (F6) is **partially resolved**:
  `tests/unit/runner/zone-tools.test.ts:762` (zone verbs) and `:854` (whole-field fan-out) now
  plant two zones, book/run orders, harvest two zones, mint two distinct lots and sell them.
  They still fast-forward maturity with `matureStands` rather than driving `advanceAllZones`
  through real season ticks, so a tick-driven advance-to-harvest probe remains open (Low finding).
- All named helpers were re-checked and have live callers; no "published helper with no caller"
  defect was found in this lens (`planPlantFanout` ← `registry-work-order-planting.ts:1946`,
  `planHarvestFanout` ← `registry-work-order-harvest.ts:700`, `mixedFieldNotice` ← three
  work-order tools, `advanceAllZones` ← `agronomy.ts:2124`, `applyZoneCompletion` ←
  `scheduler/index.ts:1147`, `plantZone`/`harvestZone`/`settleZonedHarvest` ←
  `crop-zone-commit.ts:922/1081/1065`, `zoneCropValues` ← `scoring.ts:1469`).
