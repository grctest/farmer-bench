# Stage 5 — Tool exposure

Both named tool groups are genuinely registered and reachable through the dispatcher. The gap is what they *do*: the information-value tools remain descriptive/coherence-only and offer no executable next step for an agent holding a signal.

## What works

- `infoAdviceToolEntries` (`src/farmbench/tools/registry/info-advice.ts:44`) is spread into the canonical registry (`src/farmbench/tools/registry.ts:122`), exposing `get_advice` (`:48`) and paid source reads with real ledger side effects.
- `infoValueToolEntries` (`src/farmbench/tools/registry/info-value.ts:34`) is spread at `registry.ts:124`, exposing `list_sensors`, `get_strip_trials`, `set_marketing_plan` and `get_value_of_information`.
- `attend_event` is reachable via the info-economy group (`src/farmbench/tools/registry/info-economy.ts:1221`) and mutates cash, owner hours and `knowledgeFlags`; those flags now tighten advice fidelity (`src/farmbench/tools/registry/info-advice.ts:183`). [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- `get_value_of_information` is explicitly "descriptive only" (`src/farmbench/tools/registry/info-value.ts:68-73`); its result is sensors/subscriptions/scouting/trials/calibration (`:91-119`). It returns no expected value of acting on a signal, no `enablingTool`, and no sale recommendation.
- `set_marketing_plan` wraps `record_marketing_plan` for coherence scoring (`info-value.ts:56-63`; `src/farmbench/engine/marketing-plan.ts:224`) — it cannot express a signal-driven reservation price.
- `place_limit_order`, the most natural "act on a price signal" tool, is notice-only (`fillSimulated:false`, no cash/inventory) and its fallback schema advertises `priceCents`. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

Extend `get_value_of_information` with an expected-value calculation over a stored signal and an `enablingTool`/`requires` sale recommendation; either simulate limit-order fills against the nightly close or mark the tool notice-only in its result and exclude it from sale-oriented opportunities. Add a regression test that the recommended tool settles a lot at the engine quote.

## Evidence

- `src/farmbench/tools/registry/info-advice.ts:44-48`; `src/farmbench/tools/registry/info-value.ts:34-73,91-119`; `src/farmbench/tools/registry.ts:122,124`; `src/farmbench/tools/registry/info-economy.ts:1221`.
- `src/farmbench/engine/marketing-plan.ts:224`; `src/farmbench/tools/input-schema-fallbacks.json` key `tools.place_limit_order` (`priceCents`, verified by parsing).
- Probe unavailable; registration verified from source.
