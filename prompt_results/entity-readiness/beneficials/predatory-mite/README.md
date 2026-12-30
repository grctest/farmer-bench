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

**Partially functional** — the source-verified loop is wired end to end, but a
source-verified inventory-valuation defect inflates scored NAV, the prompt's
stated target is wrong, and no runtime probe was executed.

- Technical support: **supported by source, with gaps** — all core gates
  (exposure, reachability, handler, settlement seam, expiry, observation,
  invariants) resolve in current source; two Medium/Low observation and
  economics gaps remain.
- Economic result: **not verified at runtime**. Source arithmetic gives a
  2,000¢/ac cost against a maximum 0.25 × 30% pest-loss recovery; a source-only
  audit cannot claim the dispatch path succeeds or that the release pays.

### Probe coordinates (recorded, not executed)

- Seed: `predatory-mite-audit-2026`
- Ruleset: `realism_v1` (the only ruleset; `run-config.ts#resolveRunConfig`)
- Opening scenario: `standard` (`buildStartingState(catalog)`, F-001 = 40 ac)
- Horizon: 365 days / 1,460 ticks (one crop year)
- Runtime probe: **not run** (no explicit operator authorization); all runtime
  claims are marked not re-probed. Committed test artifacts are dated evidence,
  not proof of today's runtime.

### Evidence classes used

`source-verified` = read from the current `src/`/`lat.md/`/catalog tree.
`committed-artifact` = committed schema JSON or committed test file.
No `runtime-probed` claims. No `historical` claims establish current status.

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| P-01 | High | Consuming a `beneficial:predatory_mite` lot reduces quantity but not `valueCents`; inventory NAV keeps the full lot value (state corruption / NAV inflation). |
| P-02 | Low | Prompt + source-register call the target `gray_leaf_spot` on corn; the profile targets `two_spotted_spider_mite` on soybean. |
| P-03 | Low | `lat.md/precision-agronomy.md#Beneficial insects` credits the scouting read `beneficialFieldFactor` and never names the live settlement seam. |
| P-04 | Low | Per-acre release charge is also applied on top of a per-`each` input lot purchase (double pay, unit mismatch). |
| P-05 | Low | Year-boundary window clamp is silent: the release result omits `untilDay` / `windowTruncated`. |
| P-06 | Low | The release result's `suppression` uses target ids, not pressured guilds, so it can read 0.75 on a zero-pressure field. |
| P-07 | Medium | Pest threshold alerts only name `spray_field`; they never offer `release_beneficials`. |
| P-08 | Low | Refusal payloads are thin: no valid-id list, no `enablingTool`. |
| P-09 | Low | A new release compacts `field.beneficials` to active records, dropping expired history. |
| P-10 | Low | Beneficial-release invariants do not bound `releasedDay` (1..365) or `releasedYearIndex` (>= 0). |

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
