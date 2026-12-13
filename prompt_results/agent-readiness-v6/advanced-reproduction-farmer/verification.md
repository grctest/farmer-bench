# Verification

## Method

- Read the prompt contract plus the relevant `lat.md` design docs (livestock systems, herds/detail levels, finance ledger, tool plumbing/domains/catalog, state seams, invariants, simulation, scoring).
- Traced `advancedReproductionToolEntries` through `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `fallbackArgKeysFor`, `normalizeToolArgKeys`, `validateToolArgs` and `invokeTool` into `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `syncProtocolConception`, `advanceHerdGestation` and `recordHerdBirth`.
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior AR ids only |

## Run parameters

None: no run was executed. Context horizon 365 days / 1,460 ticks (`TICKS_PER_CROP_YEAR`); sole ruleset `realism_v1`; default livestock detail `individual` (`resolveLivestockDetail`). Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime resolution of timed AI, ET success, calving and ledger postings: **not re-probed**. Findings are schema/readiness/record-cap defects established from source.
- Persona profitability over 365 days: not established.
- Committed artifacts: not consulted as proof.

## Environment limits

None; no EIO errors on the paths read.
