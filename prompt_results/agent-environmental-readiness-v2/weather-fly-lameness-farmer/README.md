# Weather–fly–lameness farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 27 against current source at commit `b22a8a34`. Narrow lens: hot months drive fly-strike, wet months drive footbath/lameness pressure, and shearing gives heat and fly relief. Breeding/genetics, ration formulation and marketing are out of scope.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

The husbandry penalty engine is **live and consequential**: `programmePenalties` runs in the nightly tick, hot and wet gates come from real weather, shearing relief is computed and settled, and condition drift diverges. But the most important mitigation path is booby-trapped: a footbath silently opts a herd into the full parasite programme and can *increase* total penalties, and the wet-month/lameness pressure never reaches observation.

**Current open finding count: 4** (1 HIGH, 3 MEDIUM). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fly band surfaces; lameness/footbath band does not. |
| 2. Fly pressure | [stage-2-fly-pressure.md](stage-2-fly-pressure.md) | Hot-month fly gate live; unmanaged worst-case is sheep-only. |
| 3. Lameness pressure | [stage-3-lameness-pressure.md](stage-3-lameness-pressure.md) | Wet-month footbath penalty live; hygiene does not feed it; not observed. |
| 4. Shearing | [stage-4-shearing.md](stage-4-shearing.md) | `shearReliefActive` and `SHEAR_HEAT_RECOVERY_SHARE` live; month band now used in a tool result. |
| 5. Hygiene | [stage-5-hygiene.md](stage-5-hygiene.md) | `checkBarnHygiene` is a paid mutation feeding disease only, not lameness or kills. |
| 6. Condition | [stage-6-condition.md](stage-6-condition.md) | Condition drift and BCS trend are live; BCS trend now observed. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired `fly-controlled` vs `lame` lens exists. |

## Previously reported, now fixed

- **`SHEAR_HEAT_RELIEF_MONTHS` was dead (was LOW).** Now read at `tools/registry/animal-care.ts:735` to label shear results with `heatRelief`. `source-verified`.
- **`bcsTrend` absent from observation (was LOW).** Now published at `tools/registry/foundation.ts:342` and `animal-care.ts:776`. `source-verified`.
- **No committed husbandry counterfactual (implied by scope).** Lens `weather-fly-lameness-farmer` is declared at `lifecycle-drivers-environmental.ts:838` and present in the committed reference artifact. `committed-artifact`.

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
