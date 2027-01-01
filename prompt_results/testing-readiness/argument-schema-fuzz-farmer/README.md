# Testing prompt: The argument / schema fuzz farmer

Audit report for `prompts/testing_prompts/15-argument-schema-fuzz-farmer.md`.
Re-derived from current source and executed fixed-seed probes on **2026-12-28**.

## Verdict

**Conformant after implementation (verified 2026-12-30).** The provider-facing
schema and dispatch validation now share one property authority (plus explicit
alias and legacy-mirror expansion); all provider-visible schemas are closed and
bounded; unknown actions and ids carry discovery hints. Every finding below is
implemented and verified by regression tests and provider-free probes. The
original 2026-12-28 audit evidence is retained for history.

**Original audit verdict (2026-12-28): partially conformant — validation is
crash-free and mostly predictable, but the provider-facing schema and dispatch
validation do not agree on a material set of arguments.**

Evidence classes:

| Class | Used for |
|---|---|
| `source-verified` | Every `src/...ts#symbol` and `lat.md/...` reference cited below, inspected in the current tree |
| `runtime-probed` | Fixed-seed (`--seed 1`) provider-free probes through `createRun` / `createSession` / `invokeToolCore` and direct `validateToolArgs` / `validate` calls |

Runtime summary:

- **533** provider-visible tools: **526** registry entries + **7** advertised name aliases, **0** placeholders.
- Schema rollout: **111** hand-written, **415** generated, **0** permissive.
- **58,165** `validateToolArgs` fuzz calls: **0** throws.
- No handler crash and no state mutation observed on malformed calls (state hash unchanged).
- Required-argument alternatives (49 tools) reject `{}` with `VALIDATION_ERROR`; required spellings are present after alias canonicalization.
- Phase gating agrees with `isToolAvailableInPhase` in all five phases (`M/A/E` counts 522, 522, 524; `N/R` 220 each).
- `isFailedEnvelope` / `isSuccessfulEnvelope` narrow correctly on observed failure/success envelopes.
- **High-severity defects:** **497** provider-declared keys across **136** tools are rejected by dispatch validation; alias normalization injects unadvertised keys that closed schemas reject; alternate snake/camel spellings of **1,717** advertised keys are rejected across **260** tools.
- **Silent acceptance:** three hand-written schemas are not closed (`repair_machine`, `recalibrate_sensor`, `get_herd_status`) and accept arbitrary unknown keys; `get_herd_status` returns `OK` for `{madeUpKey: "x"}`.
- **Opaque failure:** `manage_livestock` with an unknown action returns bare `NOT_FOUND` (`rawCode: UNKNOWN_ID`) with no allowed-action hint; `get_field_status` with an unknown field returns `{fields: []}` and `rawCode: UNKNOWN_ID` with no `message` or `enablingTool`.

## Report contents

- [verification.md](verification.md) — evidence ledger, probe commands and symbol anchors
- [alias-and-schema-probe.md](alias-and-schema-probe.md) — schema coverage, alias normalization and provider/dispatch parity
- [codes-and-boundaries.md](codes-and-boundaries.md) — codes, envelopes, phase gating, discoverability
- Per-domain tool documents:
  - [observation-and-memory.md](observation-and-memory.md)
  - [field-and-animals.md](field-and-animals.md)
  - [money-and-risk.md](money-and-risk.md)
  - [markets-and-logistics.md](markets-and-logistics.md)
  - [machinery-and-labor.md](machinery-and-labor.md)
  - [info-compliance-systems.md](info-compliance-systems.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes

## Design references read first

- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/error-model.md`
- `lat.md/public-api.md`
- `lat.md/runner-internals.md`
- `lat.md/tool-catalog.md`
- `README.md`

## Method

A fixed-seed session (`seed: "1"`) was created with `createRun` and `createSession`.
No live model provider was invoked. Direct boundary validation was exercised for
every provider-visible tool with no arguments, action-only calls, wrong types,
out-of-range values, unknown enum values, oversized strings/arrays, unknown keys,
non-object shapes, and snake/camel aliases. Dispatch behaviour was then probed on a
representative set of valid and malformed calls in a live session.
