# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState`
  (`src/farmbench/engine/scenario.ts`). Horizon: 365 days.
- All four feeds were checked separately for coverage, fee waiver, lag and noise.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- `pruneExpiredSubscriptions` **does** have a live caller: `subscribe` calls it
  (`src/farmbench/tools/registry/info-economy.ts:480-485`); the prompt's "no separate live caller"
  caveat is stale in current source.
- `hasActiveSubscription` is the duplicate authority (`info-subscriptions.ts:150-158`, called
  `info-economy.ts:486-498`).
- The nearest previous audit was `information/prepaid-subscriptions`; this document set replaces it.

## Documents read

- `lat.md/information-programs.md` (Sensors and subscriptions, Professional consultations,
  Information dating, Final program readout), `README.md`/`CHANGELOG.md` information entries.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`
  (not among the 58 files under `lat.md/`). The prompt's referenced contract section could not be
  read locally; recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/info-subscriptions.ts`, `info-network.ts`, `info-state.ts`, `observe.ts`, `observe-alerts.ts`,
`state/invariants-community.ts`, `state/invariants-sensing-marketing-water.ts`,
`tools/registry/info-economy.ts`, `info-advice.ts`, `info-common.ts`, `tools/registry.ts`,
`tools/registry-types.ts`, `tools/input-schema-fallbacks.ts(.json)`, `runner/dispatcher.ts`,
`runner/tool-validation.ts`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

Source-derived arithmetic proves coverage and term relationships but not runtime success. Economic
viability is reported separately and is not demonstrated.
