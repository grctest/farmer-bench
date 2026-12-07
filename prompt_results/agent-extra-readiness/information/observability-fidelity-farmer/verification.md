# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe, model provider, `bun test`, check chain, or lat CLI was run. Runtime evidence: **not re-probed**.

## What was verified

- `applyObservability` is a pure transform with no state argument and no mutation of its input (`src/farmbench/runner/observability.ts:185-275`).
- Its live callers are presentation-only: `buildDayPrompt` (`src/farmbench/providers/prompt.ts:530`), the dispatcher read projection (`src/farmbench/runner/dispatcher-transcript.ts:91`), and play briefing (`src/farmbench/runner/play.ts:179`).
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
