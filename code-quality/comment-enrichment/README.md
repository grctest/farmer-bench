# Comment enrichment — code-quality audit (analysis only)

This folder audits whether FarmBench's documentation comments meet the
Purpose / Owner / Sync bar in `CONTRIBUTING.md#Documentation comments`
(lines 34–52), and proposes exact, symbol-level comment rewrites. It is a
**read-only audit**: no source file, test, config, `lat.md/`, README, plan, or
generated file was changed. Every "fix" below is proposed text in
[findings-and-fixes.md](findings-and-fixes.md) for a later, explicit
implementation request.

## Scope and method

- Read the non-test design docs first, per the spec: `CONTRIBUTING.md`,
  `README.md`, and the highlighted `lat.md/design-decisions.md`,
  `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/invariants.md`.
  `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- Verified every section-4 symbol against real source (money, units, calendar,
  tick, run-config, finance-system, observe, tool-codes, errors), traced the
  @lat backlinks, and confirmed all 11 section-4 backlink targets exist in
  `lat.md/` by direct grep.
- Quantified restatement comments across `src/farmbench/**/*.ts` with grep and
  inspected representative domain-constant clusters (`core/`, `apiary-quality`,
  `elevator`, `crop-valuation`, `catalog/schemas`).
- Ran read-only validation: `bun run lint`, `bun run types`, `lat check`,
  plus a `// @lat:` backlink-target audit. No live model provider was invoked;
  no seed-dependent CLI commands were required.

## Verdict

**Coverage is high (~100%) but intent quality is uneven.** The project already
contains excellent enriched exemplars (`catalog/schemas.ts#crop-id-comment`,
`core/units.ts#CANONICAL_UNITS`, `engine/finance-system.ts` header,
`tools/tool-codes.ts` module header, `core/errors.ts` throw-kind convention,
`core/canonical.ts#compareCodeUnits`). Yet the *same files* and the very
symbols the design docs cite as authorities still carry generated restatements:
`Money` is "a named money variant used across money", `DAYS_PER_CROP_YEAR` has
an Owner but no Purpose/Sync, `CANONICAL_SYSTEM_ORDER` and `createFinanceSystem`
carry their real contract only in a file-level header far from the symbol and
its backlinks, and `buildObservation`'s hash-order obligation lives entirely in
delegated builders. The highest-value fixes are concentrated in the nine
section-4 symbols; a further systematic boilerplate backlog (~1,676 comments)
needs a triage policy rather than a blanket rewrite.

Validation is **mixed at baseline**: `bun run types` passes; `bun run lint`
fails with 42 errors, 5 of them CRLF-vs-LF format errors in the exact core
files whose comments most need enrichment; `lat check` could not be executed
in this environment (see [step-6-validation.md](step-6-validation.md)).

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Detect restatements | [step-1-detect-restatements.md](step-1-detect-restatements.md) | ~1,676 generated restatements; the nine section-4 symbols include several clear offenders. |
| 2. Enrich in place | [step-2-enrich-in-place.md](step-2-enrich-in-place.md) | Concrete Purpose/Owner/Sync rewrites drafted for each flagged symbol; no deletes. |
| 3. Preserve coverage | [step-3-preserve-coverage.md](step-3-preserve-coverage.md) | Every proposed change adds or keeps a comment line; coverage never drops; backlinks stay adjacent. |
| 4. Domain specificity | [step-4-domain-specificity.md](step-4-domain-specificity.md) | Units and provisional/calibrated status are missing on physics/money/rule constants. |
| 5. Backlinks intact | [step-5-backlinks-intact.md](step-5-backlinks-intact.md) | All 11 section-4 backlinks resolved; `@lat:` lines to be kept verbatim next to enriched text. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | types PASS; lint FAILS at baseline (CRLF in 5 core files); lat check unavailable; backlink audit PASS. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol PROPOSED comments. |

## Cross-cutting facts (source-verified)

- The Purpose/Owner/Sync standard is defined in `CONTRIBUTING.md:34-52`; the
  worked example ("Canonical crop key ...") is actually applied at
  `src/farmbench/catalog/schemas.ts:61-66` to `CropId`, while its neighbor
  `CROP_IDS` (`:42`) and `CropIdSchema` (`:69`) remain thin — the in-file
  inconsistency is the norm, not the exception.
- `Money` is a branded `number` meant to hold integer cents
  (`core/money.ts:6,9-10`); half-even helpers and `assertSafeInteger` bound it
  (`money.ts:14-19,32-55`). `CANONICAL_UNITS`/`BUSHEL_WEIGHT_POUNDS` are `as
  const` frozen vocabularies (`core/units.ts:13-36`); GDD scale is 1.8
  (`units.ts:167`, no ±32).
- `DAYS_PER_CROP_YEAR = 365` and `TICKS_PER_CROP_YEAR = DAYS × PHASES_PER_DAY`
  (`core/calendar.ts:4-8`); the clock owns the four phases
  (`calendar.ts:5` comment). Design docs tie these to bit-identical replay
  (`lat.md/design-decisions.md#Determinism first`).
- `CANONICAL_SYSTEM_ORDER` is 16 names with `clock` advanced directly and
  `scoring`/`observation` as reporting passes
  (`engine/tick.ts:15-38`); `assertSameSystemSet` rejects subsets/extras
  (`tick.ts:100-119`); `standardSystemNames` is the expected-set contract
  (`lat.md/design-decisions.md#Comparability contracts`).
- `parseRulesetId` fails closed on `['standard','realism_v1']`
  (`engine/run-config.ts:60,67-73`); `STANDARD_SPATIAL` keeps zones/grid off and
  `REALISM_SPATIAL` on (`:46-58`); standard runs stay legacy-identical
  (`lat.md/design-decisions.md#Realism behind data presence`).
- `createFinanceSystem`'s subsystem order is ledger-posting order and therefore
  hash order (`engine/finance-system.ts:1-9,72-75`); `buildObservation` delegates
  code-unit sorting to `observe-views.ts` and `observe-alerts.ts` via
  `compareCodeUnits` (`engine/observe.ts:1064-1072`;
  `observe-views.ts:618,711,743,1417,1448,1493,1838,1878`;
  `core/canonical.ts:171-186`).
- `ERROR_CODES` has 39 stable codes and `ERROR_MESSAGES` is a
  `Record<ErrorCode, string>` with a matching entry per code
  (`core/errors.ts:14-60`); tool codes are registered by a boundary test that
  re-extracts `code: '...'` literals (`tests/unit/tools/boundary.test.ts:212-230`),
  confirming the module-header claim in `tools/tool-codes.ts:10-18`.

## Deliverable rule reminder

This is documentation only. Do **not** apply `findings-and-fixes.md` to source
without a separate operator request. Proposed comments are text, not edits.
