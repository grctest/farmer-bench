# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
Method: source-first static reading; no `bun test`, no check chain, no live
provider, no dispatcher probe was run. Every claim in this report is
`source-verified` unless marked otherwise.

## Fixed context

| Field | Value |
|---|---|
| Seed | not exercised (no probe) |
| Ruleset | `realism_v1` (standard systems) |
| Opening scenario | `buildStartingState(loadCatalogBundle())` |
| Horizon | 365-day crop year (year 0), phases `morning/afternoon/evening/night` |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Caller / consumer |
|---|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#SPECIALISTS` | yes | yes | yes | 14 | `requestConsultation`, `status`, invariants |
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | 5 | `manage_consultation`, `consult_union_rep` |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | 3 | `finance-system.ts:182` (Night) |
| `src/farmbench/engine/consultation.ts#unionRepLabourAdvice` | yes | yes | yes | 2 | `unionRepLabourBlock` |
| `src/farmbench/engine/consultation.ts#unionRepLabourBlock` | yes | yes | yes | 5 | `labor-payroll.ts:51`, `observe-alerts.ts:1135` |
| `src/farmbench/engine/consultation.ts#consultEnablingTool` | yes | yes | yes | 6 | `consultationAlerts`, `status` |
| `src/farmbench/engine/consultation.ts#consultationIsFresh` | yes | yes | yes | 10 | alerts, nutrition apply, contract review |
| `src/farmbench/engine/consultation.ts#cancelConsultation` | yes | yes | yes | 4 | `manage_consultation cancel` |
| `src/farmbench/engine/consultation.ts#resolveSecondOpinion` | yes | yes | yes | 4 | `manage_consultation resolve_second_opinion` |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 | `registry.ts:150` |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 | provider prompt / parity |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | — | dispatcher phase filter |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 | fee/cancel |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 | NAV/profit |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 | alerts projection |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 | phase advance + invariants |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 | tick/facade |
| `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` | yes | yes | yes | 4 | invariants hub |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 | trusted band (not union — standing-neutral) |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 | spend authority (not read by union path) |

No anchor is zero-caller; the only symbols that are *unused in a way that
matters* are `secondOpinion.cleared` for the union gate (URN-03).

## Cited source files (all present)

- `src/farmbench/engine/consultation.ts`
- `src/farmbench/engine/info-state.ts`
- `src/farmbench/engine/clock.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/engine/finance/payroll-night.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/consultation.ts`
- `src/farmbench/tools/registry/labor-payroll.ts`
- `src/farmbench/tools/registry/finance-tax.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/providers/prompt.ts`
- `src/farmbench/core/rng.ts`

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/providers.md` | yes |
| `lat.md/machinery-labor.md#Labor` | yes (no union gate documented — URN-08) |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/information-programs.md#Professional consultations` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `README.md`, `CHANGELOG.md` | yes |

## Committed test coverage referenced (committed-artifact, not executed)

- `tests/unit/entity-readiness/contractors-union-representative.test.ts` —
  13 tests covering booking, closed schema, payroll block (positive and
  negative), status economics, cancellation, duplicate briefs, expiry boundary
  and `arrivalDay`.
- `tests/unit/tools/consultation-schema.test.ts` — schema acceptance of
  `consult_union_rep` brief/question.
- `tests/unit/engine/consultation.test.ts` — resolution delay, determinism,
  alert visibility.
- `tests/consultation-conflict.test.ts` — union advice freshness/block.

These are dated evidence, not proof of current runtime behaviour.

## What was NOT verified

- No fixed-seed 365-day run (so terminal-state durability and economic
  outcomes are not runtime-probed).
- No dispatcher call through the provider boundary and no schema validation
  execution (the closed-schema conclusion is from the declared schema shape).
- No runtime confirmation of the off-by-one timing; it is derived from
  `runTick`/`advancePhase`/`finance-system` source.

## Summary

- Source anchors checked: 20; missing: 0; exported: 20.
- lat.md references unresolved: 0.
- Findings: 9 (1 High, 3 Medium, 5 Low).
- Evidence classes used: `source-verified` throughout; no `runtime-probed`
  claims; prior tests cited only as committed-artifact.
