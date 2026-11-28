# Equipment winter-lay-up farmer — agentic readiness audit (v2, re-run)

## Verdict

**Lay-up is a real, enforced, priced mechanic; four reachability/authority gaps remain, and the profit lens is still a 1-day proxy.** `lay_up_machine` posts an 8,500-cent balanced entry, stamps `laidUp`/through-year seams and a sprayer drained-tank seam, and Night protection spares both cold-soak and storm damage. Still broken: `applyMachineLayUp` is module-private while the public tool duplicates it; the tool accepts but ignores `daysUntilFreeze`/`fuelLitres`; cold-exposure loss saturates after six nights; the tool has no busy-work-order guard.

Evidence labels: **source-verified**, **runtime-probed**, **committed-artifact** (committed config values). No live provider; nothing outside this folder modified.

## Lens

Winter lay-up of idle equipment only: is freezing-season storage realistically enforced or only a notice? Out of scope: crops, livestock, marketing except where a lay-up decision changes them.

## Key design docs (read first)

`lat.md/machinery-labor.md`, `lat.md/season-workflows.md`, `lat.md/cli-and-operations.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `machinery-system.ts#applyMachineLayUp` (`:1582`, module-private, not exported), `#MACHINE_LAY_UP_COST_CENTS = 8_500` (`:1496`), `#MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (`:1499`), protection gates (`:1488-1518`), six-night exposure cap (`:1733`), eligibility (`:1713`).
- `machinery.ts#isFreezingSeason` (`:1248`).
- `tools/registry/machinery-logistics.ts#layUpToolEntry` (`:1114`): schema `:1123-1135` declares `daysUntilFreeze`/`fuelLitres`; handler `:1136-1293` reads neither except `daysUntilFreeze` in dry-run (`:1223`); no busy-order guard.
- `observe.ts#buildObservation` laid-up view (`:1942-1954`), `observe-alerts.ts:2227`.
- `runner/lifecycle-drivers-environmental.ts#machineLens` (`:457-471`), id (`:947-953`); `scenario-library.ts:791` (`days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Deadline](stage-2-deadline.md) · 3. [Lay-up action](stage-3-lay-up-action.md) · 4. [Enforcement](stage-4-enforcement.md) · 5. [Cold exposure](stage-5-cold-exposure.md) · 6. [Cost and NAV](stage-6-cost-and-nav.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified)

- `lay_up_machine` registered phase `M/A/E` with hand-written and fallback schemas; real 8,500-cent balanced posting, `laidUp` through-year stamp, sprayer drained seam and notice.
- Protection enforced by `layUpProtectionActive`/`layUpCoverActive`, sparing cold-soak and machine storm damage.
- Covered shed requires 3,000 sq ft at 200 sq ft/implement; observation publishes laid-up state with an enabling alert.

## What is broken / missing for an AI agent

1. **High** — profit lens is a 1-day condition proxy (`lifecycle-drivers-environmental.ts:947-953`; `scenario-library.ts:791`).
2. **Medium** — `applyMachineLayUp` private; tool duplicates it (`:1582` vs `machinery-logistics.ts:1114`).
3. **Medium** — tool ignores `daysUntilFreeze`/`fuelLitres` (`:1131-1132`).
4. **Medium** — cold-exposure loss saturates after six nights (`:1733`).
5. **Low** — lay-up can be applied to a busy machine (no guard in tool handler).

## Previously-reported items that no longer reproduce

None: all five prior findings still reproduce against current source.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
