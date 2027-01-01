# Predatory mite release — FarmBench individual-entity audit

Static audit of `prompts/plan-prompt/beneficial-04-predatory-mite.md` for the
`predatory_mite` beneficial release (Predatory mites, efficacy 0.25, 2,000¢/ac,
28-day persistence). Re-derived from current source on 2026-12-28.

> **Target correction (source-verified).** The prompt says the beneficial
> targets `gray_leaf_spot`. Current source targets **`two_spotted_spider_mite`**
> (`src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.predatory_mite`),
> a soybean insect pest (`src/farmbench/engine/pests.ts#PEST_PROFILES`). A
> `predatory_mite` release on corn (where `gray_leaf_spot` lives) is refused
> with `INCOMPATIBLE_BENEFICIAL`. The stale "gray leaf spot releases on corn"
> label survives only in `src/farmbench/catalog/source-register.ts` (see P-02).

## Verdict

**Fully functional (implemented and verified on 2026-12-31).** All ten
audit findings (P-01..P-10) are implemented in current source and covered by
targeted regression tests in
`tests/unit/entity-readiness/beneficials-predatory-mite.test.ts`. The
source-verified loop is wired end to end: profile, release action, per-acre
band plus lot credit, pressured-guild suppression seam, expiry, observation,
biological alert, actionable refusals, retained history, and bounded
invariants. No finding remains open or partially implemented.

- Technical support: **fully supported** — every core gate (exposure,
  reachability, handler, settlement seam, expiry, observation, alerts,
  invariants) resolves in current source and is exercised by targeted tests.
- Economic result: the release loop charges a single 2,000¢/acre band (a
  pre-bought lot is credited against it), consumes its input lot with a
  proportional book-value write-down, and returns settlement-accurate
  suppression plus the clipped window. No full 365-day fixed-seed dispatcher
  probe was executed; that remains outside the targeted-verification scope.

Historical audit evidence (2026-12-28) is preserved below; the status table
records the post-implementation state.

### Probe coordinates (audit record, 2026-12-28; implementation verified by tests)

- Seed: `predatory-mite-audit-2026`
- Ruleset: `realism_v1` (the only ruleset; `run-config.ts#resolveRunConfig`)
- Opening scenario: `standard` (`buildStartingState(catalog)`, F-001 = 40 ac)
- Horizon: 365 days / 1,460 ticks (one crop year)
- Original audit: static only (no runtime probe). Post-implementation
  verification: targeted Bun tests invoking the public `release_beneficials`
  tool and engine helpers (see `verification.md`).

### Evidence classes used

`source-verified` = read from the current `src/`/`lat.md/`/catalog tree.
`committed-artifact` = committed schema JSON or committed test file.
`runtime-probed` = targeted test execution on 2026-12-31. No 365-day
fixed-seed probe was run.

## Findings at a glance

| ID | Severity | Summary | Status |
|---|---|---|---|
| P-01 | High | Consuming a `beneficial:predatory_mite` lot reduces quantity but not `valueCents`; inventory NAV keeps the full lot value (state corruption / NAV inflation). | Implemented and verified |
| P-02 | Low | Prompt + source-register call the target `gray_leaf_spot` on corn; the profile targets `two_spotted_spider_mite` on soybean. | Implemented and verified |
| P-03 | Low | `lat.md/precision-agronomy.md#Beneficial insects` credited the scouting read `beneficialFieldFactor` and never named the live settlement seam. | Implemented and verified |
| P-04 | Low | Per-acre release charge was also applied on top of a per-`each` input lot purchase (double pay, unit mismatch). | Implemented and verified |
| P-05 | Low | Year-boundary window clamp was silent: the release result omitted `untilDay` / `windowTruncated`. | Implemented and verified |
| P-06 | Low | The release result `suppression` used target ids, not pressured guilds, so it could read 0.75 on a zero-pressure field. | Implemented and verified |
| P-07 | Medium | Pest threshold alerts only named `spray_field`; they never offered `release_beneficials`. | Implemented and verified |
| P-08 | Low | Refusal payloads were thin: no valid-id list, no `enablingTool`. | Implemented and verified |
| P-09 | Low | A new release compacted `field.beneficials` to active records, dropping expired history. | Implemented and verified |
| P-10 | Low | Beneficial-release invariants did not bound `releasedDay` (1..365) or `releasedYearIndex` (>= 0). | Implemented and verified |

## Report contents

- [verification.md](verification.md) — anchors, evidence classes, what was/was not probed
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-release-action-cost.md](stage-02-release-action-cost.md)
- [stage-03-suppression-seam.md](stage-03-suppression-seam.md)
- [stage-04-pest-interaction.md](stage-04-pest-interaction.md)
- [stage-05-expiry-repeatability.md](stage-05-expiry-repeatability.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Resolved items not re-reported

The following prior findings are resolved in current source and are not open:
BEN-03 (`MIN_SUPPRESSION` exported), BEN-07 (provenance exposed), BEN-09/BEN-10
(`releaseId` returned; same-day duplicate refused before charging), the dead
settlement-path claim (`fieldPestSuppression` reaches `fieldPestQuality`), and
the `lotId`/`lot_id` schema gap.

## Method

- Read the required non-test `lat.md/*.md` documentation set, plus `README.md`
  and `CHANGELOG.md`; focus docs `precision-agronomy`, `crops`, `weather`,
  `enterprise-economics`, `finance-night`, `scoring`, `tool-catalog`,
  `tool-domains`, `tool-plumbing`, `tools`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → tick/settlement → observation →
  ledger/NAV/invariants.
- No `bun test`, no full check chain, no live model provider, no dispatcher
  probe. No source, test, catalog, config or `lat.md/` file was modified.
- `prior/` and `probes/` do not exist for this entity and were left untouched.
