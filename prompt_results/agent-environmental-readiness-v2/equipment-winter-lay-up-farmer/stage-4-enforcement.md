# Stage 4 — Enforcement

Question: does lay-up actually protect machines through winter, or is it a notice-only no-op?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` says the stored seam suppresses cold-soak damage; `lat.md/tool-domains.md` requires real state mutation.

## What works (source-verified)

- `src/farmbench/engine/machinery-system.ts#layUpProtectionActive` (`:1488-1498`) requires `laidUp === true` and a matching `layUpYearIndex` or `layUpThroughYearIndex >= yearIndex`; the tool stamps both (`machinery-logistics.ts:1254-1255`).
- `layUpCoverActive` (`:1507-1518`) additionally requires the referenced shed to exist with `condition > STRUCTURE_FAILED_CONDITION_PCT`, so a failed/sold shed resumes exposure. `coveredShedForNightLayUp` (`:1526-1539`) enforces 200 sq ft per implement against the shed capacity.
- `applyMachineColdExposure` (`:1647-1719`) returns untouched state for a machine whose `layUpCoverActive` is true (`:1676`), so lay-up is an effective protection seam, not a notice.
- Storm exposure also spares laid-up machines: `applyMachineStormDamage` skips `machine.laidUp === true` (`infrastructure-assets.ts:894`), giving lay-up a second real benefit.
- Lay-up blocks spraying for the year via the `sprayerLayUp` seam (`machinery-logistics.ts:1257-1265`; doc at `:1122`).

## What is broken / missing for an AI agent

- The public tool does **not** check for active/reserved work orders (unlike the Night helper at `machinery-system.ts:1557-1562`), so an agent can lay up a machine that is still bound to work; the scheduler later has to pause/refuse that work.
- The tool stamps `laidUp: true` with no `layUpRequested` (`machinery-logistics.ts:1252`), so standard-run Night passes never re-evaluate the shed; if the shed later fails, `layUpCoverActive` does revoke protection, but there is no notice telling the agent its stored machine is now exposed.

## How to fix

- Mirror the busy-order guard in `lay_up_machine`.
- Emit a `LAY_UP_COVER_LOST` notice from `layUpCoverActive` when a previously protected machine loses its shed.
