# Stage 5 - Tool exposure

Do `infoAdviceToolEntries` and `infoValueToolEntries` register reachable tools
that surface these signals?

**Verdict: Fully functional for exposure; the value tool is descriptive only.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| `get_advice` | registered, observe, phase `*`, not read-only | `src/farmbench/tools/registry/info-advice.ts:234-272` |
| Advice registry spread | into `FARM_TOOLS` | `src/farmbench/tools/registry.ts:140` |
| `list_sensors` | re-exported from info-economy | `src/farmbench/tools/registry/info-value.ts:40`, `:46-56` |
| `get_strip_trials` | re-exported | `info-value.ts:41`, `:57-66` |
| `set_marketing_plan` | re-exported | `info-value.ts:42`, `:67-76` |
| `get_value_of_information` | registered, "descriptive only" | `info-value.ts:78-194` |
| Value registry spread | into `FARM_TOOLS` | `registry.ts:142` |

## Trace

Both entry lists are spread into the tool registry. `get_advice` charges cash and
owner hours (hence `readOnly: false`) and resolves signals. `get_value_of_information`
summarizes sensors, subscriptions, scouting, trials and forecast calibration with
enabling tools - it has no settlement effect by design.

## What works

- All tools are reachable through the dispatcher.
- `get_value_of_information` discloses per-row costs and enabling tools.

## What is missing

- `get_value_of_information` is advisory-only; it cannot change a sale (AR-1).
  That is documented, but for this persona it means the "information value" leg is
  not an economic lever.

## Fix

If economic value is intended, add a decision hook that consumes the coverage
figure; otherwise keep it labelled as a readout only.

## Evidence class

source-verified.
