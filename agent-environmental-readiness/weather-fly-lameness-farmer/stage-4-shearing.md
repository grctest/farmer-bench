# Stage 4 — Shearing

Shearing is the persona's summer edge: a shorn fleece should cut fly-strike habitat and recover part of the heat-intake loss. This path is genuinely wired end to end through `husbandry_task`, but its payoff is largely advisory/notice-level, and the profit-lever tool recommends a shearing tool that does not exist.

## What works

- `husbandry_task task=shear` is registered (`src/farmbench/tools/registry/animal-care.ts:195-205`) and its handler calls `recordCareTask` (`:252`), which writes `care.lastShearYearIndex` and `care.lastShearDay` (`src/farmbench/engine/care.ts:314-318`). It also adds `woolLb` from `shearingYield(herd.head)` to `productUnits`/`productUnitsByProductId.wool` and sets `woolLastShearYearIndex` (`animal-care.ts:284-311`), guarded so one clip cannot be double-credited. [[lat.md/livestock-systems#Routine procedures]]
- `shearReliefActive(herd, clockOrdinal)` (`src/farmbench/engine/livestock-husbandry.ts:1167-1177`) returns true for sheep sheared within `SHEAR_RELIEF_DAYS = 120` (`:1157`). It is consumed in both places that matter: the fly-strike term drops from 0.4 to 0.15 for shorn sheep (`:479-486`) and the hot-weather intake multiplier recovers half the loss via `SHEAR_HEAT_RECOVERY_SHARE = 0.5` (`:331-348`, `:1160`). [[lat.md/livestock-systems#Welfare and husbandry]]
- The heat recovery changes `gainMultiplier` and `yieldMultiplier` (`livestock-husbandry.ts:341-342`), which feed weight gain (`src/farmbench/engine/livestock-tick.ts:889-899`) and product output (`:857,870-872`). So shearing has a real, if small, production effect.
- Wool reaches cash through a real chain: `manage_livestock action=collect product=wool` accepts wool for sheep (`src/farmbench/tools/livestock/registry-livestock.ts:183-187,541-598`) and mints an inventory lot (`:826`), then `sell_product wool` prices it from lots (`src/farmbench/tools/livestock/registry-livestock-sales.ts:217-219`). [[lat.md/tool-catalog#Crop and animal expansion]]

## What is broken or missing for an AI agent

- **`get_profit_levers` advertises a nonexistent tool.** The `wool` lever is `{ tool: 'shear_wool', label: 'Shear and sell wool' }` (`src/farmbench/engine/profit-opportunities.ts:163-166`), but no `shear_wool` tool is registered in `src/farmbench/tools/`; an agent following the lever gets an unknown-tool failure. The `get_profit_levers` tool (`src/farmbench/tools/registry/profit-levers.ts:13-43`) passes the list through unchanged.
- **`shearWool` is dead code.** `src/farmbench/engine/animal-enterprises.ts:149-188` defines the helper that mints a saleable `wool` inventory lot, but it has no caller anywhere in `src/`; the live path is `husbandry_task` + `collect`. [[lat.md/livestock-systems#Routine procedures]] overstates its reachability.
- **`SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]`** (`livestock-husbandry.ts:1154`) is used only as an advisory `heatRelief` boolean in the `husbandry_task` result (`animal-care.ts:466-473`); the real heat gate is `tMaxC >= 32` (`:331`). Shearing in month 5 during a heat spike gives no advisory even though the engine relief applies.
- There is no shear-relief observation field (stage 1); `careStatus` omits shear (`care.ts:213-258`), so the agent cannot tell whether the 120-day relief window is still active except by polling `programme_status` (which does not include shear either).
- The relief window is measured from `care.lastShear*`, but `shearWool` only writes `woolLastShearYearIndex`, so the two seams can diverge if a future caller uses the dead helper.

## How to fix

- Point the `wool` lever at the real tool: `tool: 'husbandry_task'` with a required `{task:'shear', herdId}` argument, or register a thin `shear_wool` tool that delegates to the existing `husbandry_task` handler. Delete or wire `animal-enterprises.ts#shearWool` so there is one live clip path.
- Publish `shearReliefActive`, `daysSinceShear` and the current strike/heat relief terms in `HerdObservation` (`observe.ts:193-210`) and include `shearDays` in `careStatus` (`care.ts:213-258`).
- Drive the `heatRelief` advisory from the same `tMaxC >= 32` condition used by `herdDiscipline` rather than a fixed month list, or remove the advisory if the engine result already carries the effective multiplier.

## Evidence

Source-verified: `animal-care.ts:195-205,252,284-311,466-473`; `care.ts:314-318`; `livestock-husbandry.ts:331-348,479-486,1154,1157,1160,1167-1177`; `animal-enterprises.ts:149-188` (no callers); `livestock-tick.ts:857,870-872,889-899`; `registry-livestock.ts:183-187,541-598,826`; `registry-livestock-sales.ts:217-219`; `profit-opportunities.ts:163-166`; `profit-levers.ts:13-43`. Runtime probe unavailable (no `bun` / injected EIO), see folder README.
