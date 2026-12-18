# Consequence audit 12 - observation, alerts and agent accountability

## Scope

Whether an agent can observe cause, severity, affected entities, progression, deadlines and enabling recovery actions before irreversible loss, and whether a hidden or worsening state passes through an observation/alert/tool-surface disclosure gap into an ignored warning and a liability or loss the agent could have avoided. Production, weather and valuation are traced only as coupling paths.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` (primary); seeds `2` and `3` declared as repeats, not executed |
| Ruleset | `realism_v1` (sole ruleset; source-verified in `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Observability | `full` primary; `noisy`, `delayed` and `missing` reasoned from `src/farmbench/runner/observability.ts` where truncation matters |
| Livestock detail | recorded `herd` per the audit prompt default; note the engine's own default in this tree is `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`), so the two labels are recorded rather than reconciled by a run |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days declared for long deadlines and legacy claims) |

No runtime probe was authorized or performed, so the identity above is a declaration for replay, not an executed run.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` during this audit.
- **committed-artifact** - stated by `lat.md/**`, `README.md` or `CHANGELOG.md`.
- **historical** - prior `prompt_results/**` reports, used as leads only.
- **runtime-probed** - none. No fixed-seed dispatcher probe, test, lint, typecheck, `lat check`, full check or live provider was run.

## Overall verdict: Partially functional

The disclosure pipeline from `src/farmbench/engine/observe.ts#buildObservation` through `src/farmbench/providers/prompt.ts#buildDayPrompt` is coherent and bounded, and the sale/disposal gates are independent of whether a warning was shown. It is not fully functional because several named hardening paths are weaker than their documentation claims:

- `src/farmbench/engine/tick.ts:110-115` runs the notice stable-id invariant only under `FARMBENCH_VALIDATE_SUMMARY=1` and against a synthetic `SUMMARY-<year>-<day>-<phase>` event key that no notice producer emits, so real suffixed notice twins are not checked (OBS-01).
- `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` compares `frostHarvestGate(input)` with a recomputation from the identical input, a tautology that can never fail (OBS-02).
- `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` has no caller anywhere in the repository (OBS-03).

No Critical or High finding was source-verified. Eleven findings (two Medium, nine Low) are documented in `findings-and-fixes.md`.

## Technical-support result: Partially functional

The core loop is sound: the registry installs its provider-visible names at module load (`src/farmbench/tools/registry.ts:973-975`), session boot asserts that install (`src/farmbench/runner/dispatcher.ts:415`), notice/alert/deadline hints resolve through one alias map (`src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool`), domain refusals keep stable codes instead of aborting (`src/farmbench/tools/tool-codes.ts#classifyToolError`, `#DOMAIN_REJECTION_CODES`), the prompt ranks alerts by severity and keeps a deadline floor (`src/farmbench/providers/prompt.ts#selectPromptAlerts`, `#truncatePromptToFloor`), and oversized results are bounded with a critical preview (`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`). The gaps are in hardening and disclosure edges, not in the main path.

## Economic result: Functional (source-derived)

The warned-and-ignored path prices through the same persisted-truth gates as the warned-and-acted path. `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is called by live livestock outlets (`src/farmbench/tools/livestock/registry-livestock.ts:2648`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:419,1392`, `src/farmbench/tools/registry/markets.ts:1533`, `src/farmbench/tools/registry/animal-care.ts:1283`), `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` gates finished goods at every outlet (`src/farmbench/tools/registry/markets.ts:185,239`, `src/farmbench/tools/registry/markets-specialty.ts:963`, `src/farmbench/tools/registry/market-channels.ts:877`, `src/farmbench/engine/market-system.ts:1612`, `src/farmbench/engine/community.ts:429`), and `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal` zeroes payable and attaches an integer-cent disposal at refusal. No alert path was found that suppresses reality or clears a gate; warnings change what the agent knows, not what the farm owes. This result is source-derived, not re-probed.

## Coverage caveats

- Runtime behaviour was not executed; every verdict is source-derived or committed-artifact.
- The four observability levels were reasoned from `src/farmbench/runner/observability.ts`, not run.
- The dashboard and web-client surfaces (`lat.md/operator-dashboard.md`, `lat.md/web-client.md`) are presentation layers over the same protocol; they were read for completeness but are not settlement authorities.
- Seed repeats and the 730-day horizon are declared in `verification.md` but not executed.
- Where a `lat.md` claim could not be re-read in source within this audit, it is labelled committed-artifact rather than source-verified.
