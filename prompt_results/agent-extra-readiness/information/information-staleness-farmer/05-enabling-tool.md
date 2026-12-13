# Stage 5 - Enabling tool

Verdict: **partial**. Every alert names a registered tool, but `order_imagery` can become permanently un-callable because expired orders are never pruned.

## What the stage promises

Each alert names a callable tool that refreshes or replaces the stale item under
a fixed seed.

## What the code does

- Advice alerts name `get_advice` (info-state.ts:265, 289; observe-alerts.ts:2840),
  registered in `infoAdviceToolEntries`
  (`src/farmbench/tools/registry/info-advice.ts:234`).
- Imagery alerts name `order_imagery` (imagery.ts:354, 377), registered with
  phase `M/A/E` (`src/farmbench/tools/registry/imagery.ts:26-52`).
- `orderImagery` (`src/farmbench/engine/imagery.ts:142-243`) refuses at
  `orders.length >= MAX_IMAGERY_ORDERS` (12) with `RECORD_CAP_EXCEEDED`
  (153-156), appends the new order (236-239), and nothing in `src/` ever removes
  or retires an order (grep: only reads and the append). `applyImageryPrescription`
  does not remove its order either (264-346).

## What works

- Both tools exist and are routed; advice refresh is always available (reads are
  evicted at `MAX_ADVICE_READS` = 16, info-state.ts:204-237).
- Stale imagery is refused by the prescription tool with `PRECONDITION_FAILED`
  and `enablingTool: 'order_imagery'` (imagery.ts:274-283), so the agent is told
  the right next step.

## What is missing

- After 12 imagery purchases (a 14-day satellite revisit reaches that around day 169; a 7-day drone revisit around day 85) the refresh tool returns
  `RECORD_CAP_EXCEEDED` forever and the alert keeps recommending it. The docs
  say "only twelve orders are retained" (`lat.md/crops.md#Precision imagery and
  decision support`), implying eviction that does not exist. ST-01.

Runtime: **not re-probed**.
