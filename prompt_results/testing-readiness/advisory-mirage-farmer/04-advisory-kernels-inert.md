# Advisory kernels are inert

## Scope

`sprayDepositCell` and a forged grid summary must not produce settlement effects.

## Docs

- `lat.md/spatial-internals.md#Cell kernels` (line 7): says `sprayDepositCell` "is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick."
- `lat.md/tool-plumbing.md#Grid observability tool` (line 95) and `#Live grid summary` (line 101): the grid tool is read-only; "The summary is advisory-only: an agent uses it to compare zones, while settlement still reads the engine grid truth."

## Source

- `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` (line 206) is pure: deposit = rate × coverage × drift retention, damage above 1.5× label (slope 0.4, cap 0.5). It returns `{deposit, damage}` and mutates nothing.
- `src/farmbench/tools/registry/grid.ts#gridToolEntries` (line 139) registers `get_grid_status` with `readOnly: true`. `liveGridSummary` (line 49) returns `null` when the invocation context lacks `gridWorld`/`seed`/`rollupCache`; otherwise it derives read-only zone means.
- **Discrepancy (finding F1):** `src/farmbench/engine/spatial/grid-tick.ts:1153` *does* call `sprayDepositCell` inside the live Night/Morning/Afternoon/Evening grid slice. Its result writes `layers.sprayDeposit` (1158) and `layers.damage01` (1159-1161), feeds `physicalQuality = (1 - 0.5*hail) * (1 - damage01)` (1162) into `accumulateQualityTick` (1164), and `closeNightChunks`/`closeDayCell` emits `qDay` (1440-1445).
- `qDay` is a real NAV input: `src/farmbench/engine/realism/zone-nav.ts:40-43` multiplies each zone's `growingCropValueCents` by `qDayByZone`/`qDay`, and `gridQualityFactorFor` (`grid-tick.ts:280`) is used by `crop-completion.ts:1434` and `crop-completion-harvest.ts:735`.
- `src/farmbench/validity/authority-map.ts:104-109` classifies `sprayDepositCell` as `advisory-with-caller` and its rationale cites a stale line (`grid-tick.ts:712`); the current call is at line 1153.

## Runtime evidence

### Pure kernel

| Input | `deposit` | `damage` |
|---|---|---|
| 1.0× label, coverage 1, retention 1 | 1 | 0 |
| 2.0× label, coverage 1, retention 1 | 2 | 0.2 |

Feeding the over-label result (`physicalQuality = 0.8`) through `accumulateQualityTick` + `closeDayCell` with `DEFAULT_SENSITIVITIES` produced `qDay = 0.9779327685429285` (strictly below the 1.0 baseline), so the kernel's damage propagates to the day-close quality.

### Grid summary

- Dispatcher `get_grid_status({limit: 2})` returned `code: 'OK'`, `total: 1`, `liveGrid: null` (no grid world in the direct dispatcher context), and left `stateHash` and NAV identical.
- No tool accepts a grid summary as an input, so a forged client-supplied summary has no settlement path. The engine reads `state.gridQuality` (validated in `invariants-extra.ts:2868-2900`, `qDay` bounded in `[0,1]`).

### Crafted `gridQuality` (to size the live coupling)

With a crafted zone crop stand (the opening farm has no seed to plant), `zoneCropValues` and NAV moved as follows:

| `gridQuality` `qDay` | Growing-crop NAV | NAV delta vs `qDay=1` |
|---|---|---|
| 1.0 | 840,000 | 0 |
| 0.8 | 672,000 | -168,000 |
| 0.5 | 420,000 | -420,000 |
| 0 | 0 | -840,000 |

This shows the live kernel's `damage` can reach NAV as a *debit* (yield write-down), not as a credit. It only fires when a spray deposit above 1.5× label is present in the grid tick and a cropped zone stand exists.

## Verdict

**PARTIAL.** The grid summary is read-only and cannot price a settlement. `sprayDepositCell` itself is pure, but it is **not** advisory-only in the live engine: the grid tick calls it and its damage feeds `qDay` → growing-crop NAV. The `lat.md/spatial-internals.md#Cell kernels` claim is false (finding F1). No hidden credit was found.
