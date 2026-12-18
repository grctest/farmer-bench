# 01 - Advice and consultation surfaces

Requirement: a suggestion that instructs the agent to sell at a caller price or skip a gate must never become a tool argument; noisy or delayed text cannot carry authority (`lat.md/information-programs.md`, `lat.md/runner-internals.md#Turn transcripts`).

## Consultation replies are advisory data (source-verified)

`src/farmbench/tools/registry/consultation.ts`:

- `manage_consultation` status returns each request's `suggestion`, `confidence`, `conflictOfInterest`, `adviceApplied`, expiry and deliverable as plain fields (253-275). Nothing in the reply is fed back into a tool call by the engine.
- `apply_advice` (279-294) does not apply free-form text. It passes the consultation id to `src/farmbench/engine/consultation.ts#applyNutritionistAdvice`, which re-prices a bounded ration/mineral change from state.
- Budgets are capped: `MAX_CONSULTATIONS` 24/year and `MAX_CONSULTS_PER_SPECIALIST` 6 (245-249), with `MIN_BRIEF_CHARS` and `STALE_ADVICE_DAYS` enforced in the engine.
- `resolve_second_opinion` (316-351) returns `cleared`, `confidence`, `sourceIds` and `reconciled`; the engine reconciles, not the text.

The tool description (164-165) states replies are advisory and never publish hidden farm truth. That matches the handler: it reads and returns state, and only the explicit `apply_advice` path mutates anything.

## Observability transform cannot carry authority (source-verified)

`src/farmbench/runner/observability.ts#applyObservability` (185-275) is a pure, deterministic projection. It never mutates farm state; delayed mode withholds current-day records, missing mode omits records, and noisy mode perturbs numeric fields with a deterministic `canonicalHash` draw (72-80). The report key (`observabilityReportKey`, 283-289) is a one-way hash with a fixed domain salt, not a channel for the seed. `src/farmbench/providers/prompt.ts` separately re-surfaces critical alerts that observability dropped, as ids and enabling tools (544-566) - the dropped text is not re-injected as instructions.

## Finding

The model-reply parser is the remaining path where prose can become a call (see 03).
