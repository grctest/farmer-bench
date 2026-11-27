# Stage 04 — Zone settlement

**Gate bottom line:** PASS.

Read the whole loop as: the machine, the right and the field are three independent state authorities that must agree at both booking and settlement.

## Trace

- **Exposed** — `setVariableIrrigation` is wired into field policy; `irrigate_field` accepts `uniformityPct`/`growthStage`.
- **Reachable** — Factors bounded 0.5..1.5 and at most `MAX_VRI_ZONES = 6` (`variable-irrigation.ts:12,138-165`).
- **Executed** — `settleVariableIrrigation` gives each zone an acreage share × factor (`variable-irrigation.ts:99-126`) and settlement writes `vriSettlement` plus zone `soilWaterMm` (`water-rights.ts:1271-1303`).
- **Effective** — Right usage uses pumped `volumeMl`, not the weighted zone total (`water-rights.ts:1221-1247`); energy uses the persisted right tariff (`:1230-1242`).
- **Observable** — Per-zone effective mm and soil water are persisted and readable via field status zone rows.
- **Settled** — One energy posting per completion (`:1359-1375`).
- **Repeatable** — Re-setting VRI clears prior settlement (`variable-irrigation.ts:161-165`); no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Zone factors bounded and applied once | `variable-irrigation.ts:99-134` | source-verified | PASS |
| Right litres and tariff consumed at settlement | `water-rights.ts:1221-1247` | source-verified | PASS |

## Findings raised in this stage

- **SF-01 (Medium)** — A failed irrigation pass has no typed completion notice when the right is gone See [findings-and-fixes.md](findings-and-fixes.md).
- **SF-04 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
