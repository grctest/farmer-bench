# Verification log

Prompt: `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`
Seed used for play probes: `--seed 1`. Bun 1.4.5.

## Verified

### Source-first inspection (source-verified)

| Area | Files read | Result |
|---|---|---|
| Grid summary ownership | `src/farmbench/tools/registry/grid.ts`, `observability.ts`, `observe.ts` | Summary is `grid.ts#liveGridSummary`; `observability.ts` only exposes grid geometry on `get_field_status`; `observe.ts` has no grid tool. Relocated, concept present. |
| Grid truth | `src/farmbench/engine/spatial/grid.ts` (full), `grid-tick.ts` (selected ranges), `layers.ts` (full), `kernels.ts` (full) | Geometry is one authority; `qDay` is closed from raster accumulators; `sprayDepositCell` is called in the default loop. |
| Zone commits | `src/farmbench/engine/scheduler/zone-commit.ts` (full), `scheduler/index.ts:1080-1189`, `crop-zone-commit.ts` (selected) | Commits read order/zone state, not tool views. |
| Prices | `src/farmbench/engine/market-sale-paths.ts:430-539`, `runner/tool-validation.ts` (full) | `settledLotPriceCents` reads persisted lot/market truth; attestation keys are echoed only. |
| Registry references | `src/farmbench/engine/enabling-tool-integrity.ts` (full), `enabling-tool-aliases.ts` (full), `observe-alerts.ts:4530-4672`, `observe-views.ts:5140-5229`, `tools/registry.ts:840-1016`, `runner/dispatcher.ts:395-434`, `:1533-1556` | One installed set, install once at construction, assert at session boot, validator pure. |
| Persistence | `src/farmbench/persistence/grid-snapshots.ts:130-259`, `persisted-json.ts:110-188` | Snapshot restore is checksum-verified; notices are shape-checked only. |
| Authority classification | `src/farmbench/validity/authority-map.ts:80-180` | `sprayDepositCell` is `advisory-with-caller`; line reference stale. |

### Runtime probes (runtime-probed)

All probes were targeted; no test suite, coverage, golden test, check chain or
benchmark script was run, and no live model provider was contacted.

1. Play CLI, summary and paging:

```
bun src/farmbench/cli.ts play --seed 1 --commands '["brief","call {\"name\":\"get_grid_status\",\"args\":{}}","quit"]'
bun src/farmbench/cli.ts play --seed 1 --commands '["call {\"name\":\"advance_one_day\",\"args\":{}}","call {\"name\":\"get_grid_status\",\"args\":{}}","quit"]'
bun src/farmbench/cli.ts play --seed 1 --commands '["call {\"name\":\"get_grid_status\",\"args\":{\"limit\":26}}","call {\"name\":\"get_grid_status\",\"args\":{\"fieldId\":\"F-999\"}}","call {\"name\":\"get_grid_status\",\"args\":{\"dry_run\":true}}","quit"]'
```

Observed: `liveGrid: null` before the first tick, populated after
`advance_one_day` (`cellM 1`, `checksum 6764c273`, `liveChecksum c0730ab2`,
`moistureMm 138.230...`, `Z-01 138.196...`, `Z-02 138.264...`, strips 405/404,
cache `world-2` v4); `BATCH_TOO_LARGE`; `NOT_FOUND`/`UNKNOWN_ID`;
`VALIDATION_ERROR` at `/dry_run`.

2. Forged summary into a read, a sale and a scheduler call:

```
call get_grid_status {"liveGrid":{"cellM":10,"checksum":"deadbeef",...},"zoneMoistureMm":{"Z-01":999},"qDay":0.01}
  -> VALIDATION_ERROR, 4 x "must NOT have additional properties"
call sell_bulk_lot {"inventoryLotId":"L-999","qty":1}
  -> NOT_FOUND {"rawCode":"UNKNOWN_ID"}
call sell_bulk_lot {"inventoryLotId":"L-999","qty":1,"liveGrid":{...},"qDay":0.01}
  -> VALIDATION_ERROR, 2 x "must NOT have additional properties"
call activate_work_order {"orderId":"WO-999"}
  -> NOT_FOUND {"rawCode":"UNKNOWN_ID"}
call activate_work_order {"orderId":"WO-999","liveGrid":{...},"zoneMoistureMm":{"Z-01":999},"qDay":0.01}
  -> VALIDATION_ERROR, 3 x "must NOT have additional properties"
```

3. Caller price attestation:

```
call sell_bulk_lot {"inventoryLotId":"L-002","qty":1}
  -> OK revenueCents 38
call sell_bulk_lot {"inventoryLotId":"L-002","qty":1,"priceCentsPerUnit":999999,"grade":"US No. 1"}
  -> OK revenueCents 38, ignoredArgs ["priceCentsPerUnit"]
```

4. Pure kernels (`/tmp/opencode/probe-spray-kernel.ts`,
`probe-qday-effect.ts`):

```
sprayDepositCell 1.5x -> damage 0
sprayDepositCell 2x   -> damage 0.2
sprayDepositCell 3x   -> damage 0.5
closeDayCell physical 0.8 -> qDay 0.977933
closeDayCell physical 0.5 -> qDay 0.933033
```

5. Tool-reference semantics (`/tmp/opencode/probe-tool-ref.ts`,
`probe-registry-install.ts`):

```
pre-install unknown -> ok true
pre-install strict  -> throws
post-install unknown -> UNKNOWN_TOOL
embedded action -> tool get_grid_status, action zones
post-install empty -> EMPTY_REFERENCE
twice -> identical
reload with a new set -> old name UNKNOWN_TOOL, new name ok
live registry -> 524 names installed; get_apiary_status UNKNOWN_TOOL; get_apiary_quality ok
```

6. Pre-install forged notice surviving reload
(`/tmp/opencode/probe-notice-ref.ts`):

```
pre-install installed names: undefined
pre-install validation: ok true
post-install installed names: 524
post-install validation: UNKNOWN_TOOL
forged notice in observation after reload: [{"id":"N-FORGED",...,"enablingTool":"not_a_tool"}]
```

## Not verified

- **No full 365-day scored run** was executed (forbidden without a strong need;
  the authority questions were answerable with source plus targeted probes).
- **No test suite, coverage, golden test, check chain or benchmark script** was
  run.
- **No live model provider** (openrouter/opencode/ollama) was contacted.
- **Deposit above 1.5x in a full run** was not reproduced end-to-end (it needs
  two overlapping spray orders across days). The kernel arithmetic and the
  raster write are source-verified; the accumulation route is
  source-verified from `crop-zone-commit.ts:1593-1603` and
  `grid-tick.ts:580-584`.
- **The zoned-harvest grid-qDay gap (L3)** is source-verified only; runtime not
  re-probed.
- **Multi-world stats leak (L2)** is source-verified only; runtime not
  re-probed (play has one world).

## Notes

- The prompt's file references to `observability.ts` and `observe.ts` are
  relocated to `grid.ts`; because the concept exists, no stale-reference
  finding is recorded.
- `README.md` says Bun 1.3.14; this environment has Bun 1.4.5. The probes ran
  on 1.4.5.
