# Verification record — `organic_transitional`

## Method

Source-first audit by direct file reads and symbol/caller searches. No `bun test`, full check chain, live model provider, or public-dispatcher execution was performed. Runtime behavior is therefore **not re-probed**; no claim in this pack is labelled `runtime-probed`.

## Setup recorded for any future probe

Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

## Files/symbols actually read

- `src/farmbench/engine/certifications.ts` — full file (status, reachability, records, audit, sale, suspension, fee, proration).
- `src/farmbench/catalog/data/certifications/certifications.json` — all definition rows.
- `src/farmbench/tools/registry/certification.ts` — all three certification tools.
- `src/farmbench/engine/observe.ts` / `observe-views.ts` / `observe-alerts.ts` — `buildObservation`, credentials slice, sales slices.
- `src/farmbench/tools/registry/observe.ts` — `get_programs` (1216+).
- All six `resolveCertificationSale` call sites (markets, market-channels, markets-tool-sell-spot, logistics, markets-specialty, livestock sales) plus `lending-night.ts:132`.
- `src/farmbench/engine/reputation.ts` and `recordWelfareReputation` caller search.
- `src/farmbench/catalog/data/markets/markets.json` — `requires_certification` rows.
- `src/farmbench/engine/clock.ts` — day range 1-365; `catalog/data/parcels.json` — 40-acre opening field.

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
