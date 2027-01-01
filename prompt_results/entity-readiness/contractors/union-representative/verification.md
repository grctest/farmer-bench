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

---

## Post-implementation verification (2026-12-31)

Environment: this workspace, Bun 1.5.0, seed `contractors-union-representative`,
`buildStartingState(loadCatalogBundle())` opening state, ruleset default
(`realism_v1`), 365-day year horizon. All commands below were run in small
scoped form against the fixed tree; no full test suite, golden regeneration or
year sweep was run.

| # | Command | Result |
|---|---|---|
| 1 | `bun test tests/unit/entity-readiness/contractors-union-representative.test.ts tests/consultation-conflict.test.ts` | PASS — 29 pass, 0 fail (21 union-rep tests incl. new URN-01..09 regressions; 8 conflict tests) |
| 2 | `bun test tests/unit/tools/consultation-schema.test.ts tests/unit/engine/consultation.test.ts` | PASS — 14 pass, 0 fail |
| 3 | `bunx biome check src/farmbench/engine/consultation.ts src/farmbench/engine/labor-system.ts src/farmbench/tools/registry.ts src/farmbench/tools/registry/consultation.ts tests/unit/entity-readiness/contractors-union-representative.test.ts tests/consultation-conflict.test.ts` | PASS — 6 files checked, 0 errors (1 info) |
| 4 | `bunx tsc --noEmit -p tsconfig.union-check.json` (scoped temp tsconfig covering the changed source and test files) | PASS — exit 0, no diagnostics (`tsconfig.union-check.json` removed after run) |
| 5 | `bun run /tmp/probe-union-grace.ts` (Night payroll aging with and without a fresh confident union review) | PASS — `no union overdue: 4 union overdue: 2` (2-day grace consumed) |
| 6 | `lat check` | 302 pre-existing errors repo-wide; filtered output contains no error for `lat.md/information-programs.md` or `lat.md/machinery-labor.md` |

### Fixed behavior exercised

- `URN-01` — labour reply alert/enabling tool names `pay_payroll` /
  `get_labour_compliance_status`, never `spray_field`, `scout_field` or
  `record_crop_plan`.
- `URN-02` — fresh confident union advice returns `UNION_PAYROLL_GRACE_DAYS`
  (2) and the Night labor pass subtracts it from `payrollOverdueDays`; low
  confidence/stale advice returns 0.
- `URN-03` — a record with `secondOpinion.cleared === true` yields
  `unionRepLabourBlock === null` and `pay_payroll` succeeds.
- `URN-04` — booking on day D resolves on day D's Night pass for lag 1.
- `URN-05` — horizon/topic failures carry `arrivalYearIndex`, `arrivalDay`,
  `field` in the tool result `data`.
- `URN-06` — sealed ledger year returns `PRECONDITION_FAILED` with
  `enablingTool: get_balance_sheet` and no posting.
- `URN-07` — legacy (no expiry stamp) union record agrees between ready/expired
  alerts and `unionRepLabourBlock` on the inclusive 90-day boundary.
- `URN-08` — `lat.md/information-programs.md#Professional consultations`,
  `lat.md/machinery-labor.md#Labor` and the tool descriptions describe the
  payroll gate plus grace.
- `URN-09` — `consult_union_rep` is present in
  `INFORMATION_DOMAIN_TOOL_NAMES`.

### Stale generated artifacts (not regenerated)

Tool descriptions for `manage_consultation` / `consult_union_rep` changed, so any
derived tool-description manifest or API doc will be stale until regenerated in
a build window (`bun run api:manifest` / `bun run docs:tools` were not run).

### Still not exercised

- No full fixed-seed 365-day run was executed (compute-limited by instruction);
  the entity's terminal durability remains proven by the bounded unit tests and
  invariants, not by a whole-season run.
