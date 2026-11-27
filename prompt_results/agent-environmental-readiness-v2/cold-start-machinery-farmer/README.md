# Cold-start machinery farmer — agentic readiness audit (v2)

## Verdict

**Mechanics are live and consequential; one cited constant is stale and the profit lens is a proxy.** Freezing is temperature-driven, summer diesel in a freeze yields a 25% cold-start failure risk that is added to the Night breakdown roll, cold-season wear is doubled, a capability gate refuses cold starts, and unstored machines lose condition/resale nightly. `COLD_START_UPSET_PCT` does **not** exist in current source; the upset is an inline `0.25` literal. The committed profit lens is a 1-day machine-condition proxy, not a freezing-season run.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. Read-only pure-function probes were run with Node's TS stripper; no live provider was invoked and nothing outside this folder was modified. Claims are labelled **source-verified** / **runtime-probed**.

## Lens

Cold-weather machinery failure only: does freezing weather disable equipment and cost money, or is it a notice? Out of scope: crops, livestock, marketing, energy except where a cold-start decision changes them.

## Key design docs

- `lat.md/machinery-labor.md#Machinery wear` — condition, breakdown, repair, `coldStartFailureRisk`.
- `lat.md/season-workflows.md` — 365-day horizon and work windows.
- `lat.md/cli-and-operations.md` — operations tooling and status reporting.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — machinery groups and fallback schemas.

## Key source symbols (verified present unless noted)

- `src/farmbench/engine/machinery.ts#isFreezingSeason` (`:1248`), `#coldStartFailureRisk` (`:1307`), `#breakdownHazard` (`:266`), `#applyMachineWear` (`:232`), `#machineFuelBurnL` (`:1280`), `#COLD_WEAR_MULTIPLIER` (`:140`, 2).
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`:217`; coldRisk `:317-320`, uplift `:379`, cap `:380`, wear factor `:382`), `#applyMachineColdExposure` (`:1647-1719`, private), `#MACHINE_LAY_UP_NOTICE` (`:1458`).
- `src/farmbench/engine/scheduler/machine-capability.ts:233-249` — `COLD_START_REFUSED` gate.
- `src/farmbench/engine/observe.ts#buildObservation` publishes `coldStartRiskPct` (`:1944`) and `mudWorkHours` (`:1947`); `observe-alerts.ts:1102-1108` emits the cold-start alert.
- **Absent:** `src/farmbench/engine/machinery-system.ts#COLD_START_UPSET_PCT` — no match anywhere in `src/` (grep verified); the only risk magnitudes are `0.25` literals at `machinery.ts:1312,1323`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineLens` (`:457`), lens entry (`:940-946`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Freezing detection](stage-2-freezing-detection.md)
3. [Cold-start risk](stage-3-cold-start-risk.md)
4. [Breakdown hazard](stage-4-breakdown-hazard.md)
5. [Wear](stage-5-wear.md)
6. [Mitigation](stage-6-mitigation.md)
7. [Profit](stage-7-profit.md)

## What works

- `get_machinery_status` publishes cold-start risk %, laid-up/freezing state, condition and enabling tools (`tools/registry/machinery.ts:777-804`; `observe.ts:1942-1954`).
- Temperature-driven freeze detection beats calendar-only planning; a warm December day is not a freeze.
- The 25% cold-start risk feeds the Night breakdown roll and a refusal gate with `refuel` as the enabling tool.
- Cold-season wear is doubled, and unstored machines lose condition/resale each freezing night (capped at six losses per year).

## What is broken / missing

- **Medium:** cited `COLD_START_UPSET_PCT` is absent; the 0.25 risk is an unexported literal duplicated in two helpers.
- **Medium:** cold-start risk applies only to machines with a fuel tank; sprayers without fuel rely on a separate exposure path and never receive the breakdown uplift.
- **High:** profit lens is a 1-day machine-condition proxy (`lifecycle-drivers-environmental.ts:940-946`).

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
