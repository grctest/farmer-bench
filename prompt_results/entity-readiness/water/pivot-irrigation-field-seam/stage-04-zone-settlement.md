# Stage 04 — Zone settlement

**Gate bottom line:** PASS

machine, right and field are three independent state authorities that must agree at booking and settlement.

## Trace

- **Exposed** — `setVariableIrrigation` is wired into field policy; `irrigate_field` accepts `uniformityPct`/`growthStage`.
- **Reachable** — Zone factors are bounded 0.5..1.5 and at most `MAX_VRI_ZONES = 6` (`variable-irrigation.ts`).
- **Executed** — `settleVariableIrrigation` (`variable-irrigation.ts:99-126`) gives each zone an acreage share × factor and settlement writes zone soil water.
- **Effective** — Right usage uses pumped volume, not the weighted zone total; energy uses the persisted right tariff.
- **Observable** — Per-zone effective mm and soil water are persisted and readable via field status.
- **Settled** — One energy posting per completion.
- **Repeatable** — Re-setting VRI clears prior settlement (`setVariableIrrigation:138-165`); no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Zone factors bounded and applied once | `variable-irrigation.ts:99-165` | source-verified | PASS |
| Right litres and tariff consumed at settlement | `water-rights.ts:1220-1247` | source-verified | PASS |

## Findings raised in this stage

- **SF-01 (Medium)** — a failed irrigation pass has no typed completion notice when the right is gone. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
