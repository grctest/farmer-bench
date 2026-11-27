# Verification record — `parasitic_wasp`

## Method

Source-first audit by direct file reads and symbol/caller searches. No `bun test`, full check chain, live model provider, or public-dispatcher execution was performed. Runtime behavior is therefore **not re-probed**; no claim in this pack is labelled `runtime-probed`.

## Setup recorded for any future probe

Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

## Files/symbols actually read

- `src/farmbench/engine/beneficials.ts` — full file (profiles, cap, floor, release path, suppression math, provenance, observation view).
- `src/farmbench/engine/agronomy.ts` — `fieldPestSuppression` (441-453), `fieldPestQuality` (558-609), harvest caller (1141-1183).
- `src/farmbench/tools/registry/field-work.ts` — `scout_field` (356-599), `release_beneficials` (1205-1257).
- `src/farmbench/tools/registry.ts` — `REQUIRED_TOOL_ARGS` (339-342), `availableToolsForState` (714-733), `providerVisibleTools` (736-738), `exportToolSchemas` (802-860).
- `src/farmbench/engine/tick.ts` — `runTick` (80-106); `src/farmbench/engine/state/invariants-extra.ts` (404-420).
- `src/farmbench/engine/observe.ts` / `observe-alerts.ts` / `observe-views.ts` — release observation seam.
- `src/farmbench/engine/pests.ts` — `PEST_PROFILES` cropIds for the target pests.
- `src/farmbench/engine/state/field-state.ts` — `BeneficialRelease` (287-293).
- Catalog check: no `beneficial:*` product id exists in `src/farmbench/catalog/data/products/*.json`; `order_input` requires a catalog product (`inputs.ts:154-158`).

## Evidence-label summary

- **source-verified:** all implementation claims in the stage documents and findings.
- **committed-artifact:** catalog JSON terms and `lat.md/` design docs, treated as dated evidence only.
- **runtime-probed:** none — explicitly not claimed.
- **historical:** none used to establish status; prior reports were not consulted for current state.

## What was NOT verified

- No fixed-seed 365-day dispatcher run, so dispatcher validation/normalization/idempotency success, economic profitability, and paired treated-vs-control deltas are **not verified**.
- No `assertStateInvariants` runtime execution across a tick/year boundary, although the invariant code was read.
- No tool-schema emission was executed; schema parity statements are source-derived from `REQUIRED_TOOL_ARGS`/`validationSchemaFor`/`exportToolSchemas`.

## Reproduction note

A later operator may re-run this audit with explicit authorization using the recorded seed/ruleset/scenario/horizon. Until then, this pack establishes defects and source-level reachability only, never runtime success.

## Graph validation

`node_modules/.bin/lat check` was run after the audit: **All checks passed**. No lat.md file was modified.
