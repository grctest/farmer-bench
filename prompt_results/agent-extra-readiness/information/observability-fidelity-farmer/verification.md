# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe, model provider, `bun test`, check chain, or lat CLI was run. Runtime evidence: **not re-probed**.

## What was verified

- `applyObservability` is a pure transform with no state argument and no mutation of its input (`src/farmbench/runner/observability.ts:185-275`).
- Its live callers are presentation-only: `buildDayPrompt` (`src/farmbench/providers/prompt.ts:530`), the dispatcher read projection (`src/farmbench/runner/dispatcher-transcript.ts:91`), and play briefing (`src/farmbench/runner/play.ts:179`, which actually calls `applyAgentObservability` - corrected in the enhancement pass).
- `buildObservation` has no fidelity option (`src/farmbench/engine/observe.ts:2500-2517`).
- Dispatch projection happens after the handler and state commit (`src/farmbench/runner/dispatcher.ts:961-967`).
- Only read-only tools are projected (`src/farmbench/runner/dispatcher-transcript.ts:70`; `src/farmbench/tools/registry-types.ts:128-131`).
- The delayed branch fails to recompute `noticeCount` (`src/farmbench/runner/observability.ts:213-240`).

## What was not verified

- Runtime equality of canonical state hashes, tool payloads and settled cash across fidelity levels for a 365-day seed-1 run.
- Whether the fixed-seed year actually exercises `missing` through the provider path (scenario config collapses `missing` to `full`; `src/farmbench/runner/scenario-library.ts:789-803`).

## rg / grep queries used

- `applyObservability|applyAgentObservability|observabilityReportKey` over `src/farmbench`.
- `observability|fidelity` over `src/farmbench/engine/observe.ts`.
- `noticeCount|workOrderCount|fieldCount|alertCount` over `src/farmbench`.
- `reportKey` over `src/farmbench`.
- `fallbackArgKeysFor|COMMON_TOOL_ARG_KEYS|REJECTED_PRICE_ARG_KEYS|PRICE_ARGS_USED_BY_TOOL|toolArgSchema` over `src/farmbench`.
- `observationWithSessionContext` over `src/farmbench`.

## Evidence summary

| Claim | Class |
| --- | --- |
| Fidelity is applied only at presentation | source-verified |
| Canonical state is never written from a projection | source-verified |
| `delayed` noticeCount bug | source-verified |
| `full` lacks reportKey | source-verified |
| Cross-level settlement equality | not re-probed |

## Enhancement pass

### Re-verified from current source

- F-10-01: delayed branch spreads the observation and filters only `notices` (`observability.ts:213-240`); missing recomputes `noticeCount` (`:265`). Extended scope: `noticesDropped`/`actionableNotices` (`observe.ts:2015-2017`, emitted at `:3257-3258`) are stale in both branches.
- F-10-02: `full` early return (`observability.ts:190`) still precedes `reportKey` (`:194`).
- F-10-03: read projection at `dispatcher-transcript.ts:71-80`; documented contract at `lat.md/providers.md:43`.
- F-10-04: `MISSING_RECORD_KEYS` (`observability.ts:292-315`) includes `alerts`/`deadlines`; `get_observation` uses the narrower `applyObservability` (`dispatcher-transcript.ts:91`).
- F-10-05: `unobservableCriticalAlerts` (`prompt.ts:535-551`) is prompt-only; the read path (`dispatcher-transcript.ts:91-94`) omits it.
- Projection runs after commit (`dispatcher.ts:961-967`) and only read-only tools are projected (`dispatcher-transcript.ts:70`).

### Citation correction

`play.ts:179` calls `applyAgentObservability`, not `applyObservability` (`play.ts:179-184`).

### New finding

- NEW-01 (Low): `missing` omission draws are keyed by tick (`observability.ts:87-94`, `:158`), so `observationDelta` over two projected views (`dispatcher-transcript.ts:95-97`, `observe.ts:3592-3608`) reports phantom added/removed records when nothing changed.

### Grep/read queries used in this pass

- `applyObservability|applyAgentObservability` over `src/farmbench/runner`
- `noticeCount|workOrderCount|fieldCount|alertCount` over `src/farmbench/engine/observe.ts`
- `noticesDropped|actionableNotices` over `src/farmbench/engine/observe.ts`
- `interface AlertObservation|type AlertObservation` over `src/farmbench`
- `transcript?:|transcript:` over `src/farmbench`
- Direct reads of `runner/observability.ts`, `runner/dispatcher-transcript.ts`, `runner/play.ts:160-200`, `providers/prompt.ts:500-620`, `engine/observe.ts:1940-2020`, `:3240-3280`, `:3565-3652`, `engine/state/invariants-extra.ts:1670-1710`, `runner/scenario-library.ts:785-810`, `runner/run-provenance.ts`, `lat.md/providers.md`.

### What could not be re-verified

- Runtime equality of canonical state hashes, tool payloads and settled cash across fidelity levels for a 365-day run: no dispatcher probe authorized.
- Whether the fixed-seed year exercises `missing` through the provider path (scenario config collapses `missing` to `full` at `scenario-library.ts:789-803`).

### Evidence classes

Original findings and NEW-01: source-verified. The documented-contract claim is committed-artifact. No runtime-probed or historical claims were added.
