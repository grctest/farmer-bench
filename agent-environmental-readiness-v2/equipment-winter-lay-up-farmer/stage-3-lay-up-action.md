# Stage 3 — Lay-up action

Question: can the agent fog and store machines at a real cost?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` notes the public `lay_up_machine` tool sets `layUpRequested` and lays machines up in `standard` runs via the shared night pass.

## What works

- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (`:704-809`) registers `lay_up_machine` (`order 72.8`, domain `machinery`, phase `M/A/E`) with a closed schema `{machineId}`. It validates the machine, rejects already-laid-up machines, checks cash, posts `repairs`/`cash` for `MACHINE_LAY_UP_COST_CENTS` (8,500 c = $85, `machinery-system.ts:962`), stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` (`:768-775`), and emits a `MACHINE_LAID_UP` notice with a unique id (`:785-798`).
- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:984-1051`) runs on Night (`machinery-system.ts:304-307`) and completes the request: in `standard` it only acts on `layUpRequested === true` (`:988-995`), skips out-of-service/busy machines (`:999-1005`), posts the cost if not already posted by the tool (idempotent per year via `layUpYearIndex`, `:996`), and stamps the same seam.
- Fallback schema for `lay_up_machine` exposes `machineId`/`machine_id` (`input-schema-fallbacks.json`), so a native tool caller can invoke it.

## What is broken / missing

- The $85 cost is a **flat per-machine amount** independent of machine size, condition or exposure (`machinery-system.ts:962`), so the economic trade-off is crude.
- Because the tool already stamps `laidUp: true` immediately, the night pass's idempotence check (`:996`) means the night pass mostly re-affirms the tool action in `standard`; the two write paths are near-duplicate logic that could diverge.
- There is no "fog + fuel as separate actions" granularity — lay-up is one atomic flag.

## How to fix

- Price lay-up from machine size/condition (e.g. a published per-kind cost table) and publish the quote in `get_machinery_status` before the call.
- Consolidate the tool and night-pass writes into one helper so `layUpRequested` and `laidUp` cannot disagree.
