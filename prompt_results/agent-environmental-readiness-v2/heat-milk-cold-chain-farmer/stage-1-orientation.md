# Stage 1 — Orientation

**Question:** can a fixed-seed agent see ambient heat, tank temperature, cooling capacity and dump risk before saleable milk is lost?

**Design intent:** `lat.md/livestock.md#Dairy and processing` says `dairyTankTick` tracks temperature and `tankDumpNotice` flags a failed cold chain; `lat.md/enterprise-economics.md#Apiary quality` and `lat.md/tool-catalog.md#Field and animals` place `manage_dairy` on the animal-care surface.

**Source-verified surfaces (no runtime probe run):**
- `src/farmbench/engine/observe.ts:886-919` defines the per-herd observation view including `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare`.
- `src/farmbench/engine/observe-views.ts:2183-2199` populates those for dairy herds (`cooler = coolerForHerdWithTank`, `dumpShare: tankDumpShare(herd.tankTempC ?? 3)`); `tankTempC` is emitted at `:2216`.
- `src/farmbench/tools/registry/animal-care.ts:1674-1679` registers `manage_dairy` with `action=get_dairy_status`; the handler at `:1832-1859` returns `tankTempC`, `ambientC`, `requiredCapacityCPerTick`, `holdsTarget`, `dumpShare`, `milkHold*`, `scc`, `milkingsPerDay`.
- `ambientC` comes from `weatherForRunDay({seed, climate, yearIndex, day}).tMaxC` at `animal-care.ts:1704-1709` — the same day/seed authority as the nightly tick.

**Traced caller chain:** dispatcher → `manage_dairy` (`animal-care.ts:1674`) → `coolerForHerdWithTank` (`dairy-operations.ts:299`) → `weatherForRunDay` (`weather.ts:1586`) → `requiredCoolerCapacityCPerTick` (`dairy-operations.ts:174`) → result payload.

**Assessment:** Exposed and reachable. An agent that calls `get_observation` sees temperature/capacity/dump share, and `get_dairy_status` adds the exact capacity required to hold target plus a boolean `holdsTarget`. The same weather truth drives the loss path, so early warning is possible. The one defect is at the *alert* layer (see stage 3): the high-severity alert does not re-derive the dump share.

**Fix priority:** see F1 in `findings-and-fixes.md`.
