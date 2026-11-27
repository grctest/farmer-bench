# Stage 5 — Lay-up

Persona step: check whether a freezing-season lay-up notice and cost post at all in a standard season.

## Source-verified

`src/farmbench/engine/machinery-system.ts#applyMachineLayUp:1541-…`:
- `automatic = state.runConfig?.rulesetId === 'realism_v1'` (1542); under realism it requires `isFreezingSeason(clock.day)` (1544);
- under `standard` it returns early unless some machine has `layUpRequested === true` (1545–1549), and per machine skips unless `layUpRequested` (1552);
- requires a covered shed, not out-of-service, not busy (1554–1562);
- posts `repairs` debit / `cash` credit for `MACHINE_LAY_UP_COST_CENTS` (1570–1587), stamps `laidUp`, `layUpThroughYearIndex`, and emits `MACHINE_LAY_UP_NOTICE` (`code: 'MACHINE_LAID_UP'`, 1612–1625).

`MACHINE_LAY_UP_NOTICE` constant is defined at `machinery-system.ts:1458`. The public `lay_up_machine` tool (`src/farmbench/tools/registry/machinery-logistics.ts`) sets `layUpRequested`; `lat.md/machinery-labor.md#Acquisition and auctions` confirms standard lay-up works through that tool and that odometer is realism-only.

## What works / what is broken

- **Works**: standard seasons can lay up and post the cost when the agent explicitly calls `lay_up_machine`; the notice is in `NOTICE_TOOL_BY_CODE` (`MACHINE_LAID_UP → unlay_machine`) so it is actionable.
- **Broken**: there is no automatic freezing-season lay-up or cost in `standard` — a freezing standard-season tick with no explicit tool call produces neither `MACHINE_LAY_UP_NOTICE` nor its cost. The prompt's "in a freezing season, does it post at all in a standard season?" answer is: only via explicit agent action.
- **Fix**: if the persona requires automatic seasonal lay-up in standard runs, add a standard-season branch in `applyMachineLayUp` gated on `isFreezingSeason` and a machine not in use, or document the explicit-tool requirement in `lat.md/machinery-labor.md#Acquisition and auctions`. (Do not change the standard hash contract without regenerating the reference year.)
