# Equipment operator (operator) — verification record

## Verified by direct read
- Tool registry and plumbing: tools/registry.ts (TOOL_REGISTRY :578, availableToolsForState :714, providerVisibleTools :736, exportToolSchemas :802), dispatcher.ts (:832/:857/:915), tool-validation.ts:39, registry-types.ts:325.
- Worker engines: labor.ts, labor-system.ts, wellbeing-system.ts, workforce.ts, labour-management.ts, delegation.ts, worker-performance.ts, crew-morale.ts, task-assignments.ts, scheduler/index.ts, scheduler/capacity.ts, observe.ts / observe-views.ts, ledger.ts, scoring.ts, invariants.
- Design docs named in the prompt and root README.md / CHANGELOG.md metadata.

## Not verified
- No runtime dispatcher invocation, no fixed-seed 365-day run, no `bun test`, no `lat check`, no live model provider.
- No runtime proof that a worker action reaches settlement or survives a tick/year boundary; no claim of runtime success is made.
- Prior audit folders were not consulted as evidence of current status.

## Evidence classes
source-verified: every stage claim. committed-artifact: none relied on. runtime-probed: none. historical: pre-existing audit folders, excluded.

## Verdict
Partially functional. Technical support and economics reported separately; profitability is not inferred from the scripted reference or one seed.
