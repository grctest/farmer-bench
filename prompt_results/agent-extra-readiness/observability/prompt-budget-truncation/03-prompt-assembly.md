# 03 — Prompt assembly

## Scope

Confirm `buildDayPrompt` renders alerts, deadlines and the `Available tools:`
line before any trimming, and that the view is the observability-transformed
observation (`prompts/.../12-prompt-budget-truncation-farmer.md` §3.3;
`lat.md/providers.md#Fidelity and perturbation`).

## What the contract says

- `buildDayPrompt` defaults to a 12,000-character observation budget; the
  prompt template carries a stable identity (`PROMPT_TEMPLATE_VERSION =`
  `farmbench-agent-v2`, `PROMPT_TEMPLATE_HASH`).
- Observability and perturbation change what the model sees, never canonical
  state; `applyObservability` is applied at the prompt boundary
  (`lat.md/providers.md#Fidelity and perturbation`).
- `buildDayPrompt` keeps the highest-severity alerts, deduplicates by id and
  reports dropped counts; enabling tools lead the 200-name slice
  (`lat.md/providers.md#Agent observability`).

## What works

`probe-03` on a fresh seed-1 day 1:

- `buildDayPrompt(session, 0, 500_000)` renders the **complete** observation:
  18 alerts, 7 deadlines, 0 notices, `promptChars = 103,496`, `overflow = false`,
  empty `trimmedSections`. Every sampled alert id (`reserve:feed:H-001`,
  `farmplan:unfiled`, `machine:condition_service:chisel_plow_12ft`) and deadline
  id (`lease_rent:lease-rent-home_place_40-0-1`,
  `filing:insurance_sales_closing`, `insurance:rma:sales_closing`) is present
  in the prompt text.
- The prompt opens with the versioned template line, then
  `Available tools: …` (3,833 chars, 200 names), then `Core tool args: …`,
  protocol rules, `Memory:`, `Today transcript:`, optional `Last batch
  results:`, and finally `Observation: <JSON>`.
- `applyObservability` runs before prompt selection: `observation =
  applyObservability(rawObservation, { level, seed })` (`prompt.ts:553-557`),
  and `unobservableCriticalAlerts` records critical alerts hidden by a reduced
  level (`prompt.ts:559-575`).
- `selectPromptAlerts` deduplicates by id with highest severity winning
  (`prompt.ts:296-310`).

## What is broken or missing for an agent

- **The untrimmed observation is 97,880 chars; the 12,000 default budget cannot
  hold it.** On the default 12k window, one trim pass yields 78,242 chars and
  `overflow: true` until `runProviderDay` applies the floor cut — so "prompt
  assembly" is never actually observed untrimmed in a fallback-window run.
- **`unobservableCriticalAlerts` is published on the `PromptWindow` but never
  forwarded to the persisted provider-turn evidence** (see F7). The field is
  dropped by `promptWindowEvidence` in `session.ts`, so a reduced-observability
  accountability gap cannot be read from the run store.
- **`window` itself carries no `contextSource`**; the source lives only on the
  session transcript entry.

## Evidence

- `source-verified`: `src/farmbench/providers/prompt.ts#buildDayPrompt`
  (line 511), `selectPromptAlerts` (line 296), `visibleToolNames` (line 335),
  `src/farmbench/runner/observability.ts#applyObservability`.
- `runtime-probed-seed1`: `probes/probe-03-prompt-assembly.seed1.ts` /
  `.seed1.out`.
- Finding references: F1 (window collapse), F7 (lost window evidence fields).

