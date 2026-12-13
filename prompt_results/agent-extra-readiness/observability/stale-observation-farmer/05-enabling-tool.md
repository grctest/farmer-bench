# Stage 5 - Enabling tool

Does a stale or unusable reading name the tool that can refresh or apply it?

## Contract

An alert that cannot name its resolution tool leaves the agent at a dead end;
the prompt asks for the enabling tool on stale/unusable reads.

## What the source shows (verified)

- Every imagery alert carries the structured field
  `enablingTool: 'order_imagery'` (`src/farmbench/engine/imagery.ts:349-379`),
  and the observation row type has that field
  (`src/farmbench/engine/observe.ts:1704-1705`).
- Applying a prescription to a stale order returns `PRECONDITION_FAILED` with
  `enablingTool: 'order_imagery'` and a reason (`imagery.ts:274-283`).
- Applying with no management zones returns `NO_MANAGEMENT_ZONES` with
  `enablingTool: 'soil_test'` and `args: { samplingMode: 'precision_grid' }`
  (`imagery.ts:292-303`).
- `get_imagery_status` republishes `enablingTool: 'order_imagery'`
  (`src/farmbench/tools/registry/imagery.ts:98`).

## Note

- **SO-05 (Info)** - the human-readable alert message does not name the tool
  ("Imagery reading for F-001 is stale"); only the structured field does
  (`imagery.ts:372-375`). This is acceptable for a tool-consuming agent but is a
  difference from alerts whose text embeds the tool name.

## Verdict

**Enabling tools are named** for both refresh and apply paths.
