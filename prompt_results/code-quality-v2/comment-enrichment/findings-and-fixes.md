# Findings and fixes — comment enrichment (analysis only)

Severity-ranked from a fresh, source-verified read on 2026-11-27. No source, test, config, `lat.md/`, README or generated file was edited; every fix is a proposed comment rewrite for a later, separately authorized pass.

| ID | Severity | Finding |
|---|---|---|
| C-01 | High | 440 leading comments still only restate the symbol name, violating `CONTRIBUTING.md:36-42`. |
| C-02 | High | `engine/clock.ts:20` `PHASE_WINDOWS` comment omits the hour vs round-budget unit distinction and its sync owner. |
| C-03 | Medium | `catalog/provisional.ts:26` `provisional` has no provenance warning; tag status could be mistaken for calibrated truth. |
| C-04 | Medium | `engine/bees.ts:357`, `engine/care.ts:548`, `core/units.ts:123` state no unit/scale or consumer. |
| C-05 | Low | `engine/run-config.ts#parseRulesetId` has no adjacent `@lat:`, though `lat.md/architecture.md:29` documents it. |
| C-06 | Info | Anchors `Money`, `ERROR_CODES`, `CANONICAL_TOOL_ERROR_CODES`, `CANONICAL_SYSTEM_ORDER`, `createFinanceSystem`, `buildObservation` already carry intent — do not rewrite. |

## C-01 — High — 440 restatements

**Evidence.** AST scan of 616 non-artifact `.ts` files; first-sentence ≤45 chars and name-equivalent. Confirmed examples: `catalog/provisional.ts:26 "/** Provisional. */"`, `cli/commands/replay.ts:76 "/** Run replay. */"`, `engine/ancillary-income.ts:203 "/** Require non negative. */"`, `engine/crop-quality.ts:38 "/** Clamp. */"`, `:43 "/** Assert finite. */"`, `engine/care.ts:548 "/** Days since. */"`, `engine/application-constraints.ts:124 "/** Refuse. */"`.

**Fix.** Apply the exact rewrites in [step-2-enrich-in-place.md](step-2-enrich-in-place.md), then work the remaining candidates module by module in the same three-field shape. Never delete a comment to "clean up" (`CONTRIBUTING.md:36`). Prioritise helpers that feed money, units, calendar and result codes because a misuse there changes hashed state or the agent-visible contract.

## C-02 — High — PHASE_WINDOWS units and authority

**Evidence.** `src/farmbench/engine/clock.ts:20` `PHASE_WINDOWS` has `startHour`/`endHour` (6-12, 12-17, 17-21, 21-6) and `maxRounds` (5/4/4/…) but the comment at :19 is only "Phase windows and provisional action budgets." `lat.md/simulation.md` and `lat.md/tool-domains.md` tie `maxRounds` to dispatcher rounds, not hours.

**Fix.** Enrich the comment on `PHASE_WINDOWS` with Purpose (operator clock and round budget), Owner (`engine/clock.ts`), Sync: hours are local clock hours in `[0,24)` with night wrapping; `maxRounds` is a dispatcher round budget that must stay in lockstep with `maxRoundsForPhase` and the round-limit tests; changing either changes phase-closing behavior. Do not change any value.

## C-03 — Medium — provisional provenance missing from comment

**Evidence.** `catalog/provisional.ts:26` `provisional(constantId, value, owner, issue)`; `CONTRIBUTING.md:62-64` requires every estimate to keep its `provenance` block and provisional data to be tagged `estimate`/`low`. `lat.md/catalog-domains.md` and `lat.md/catalog-loaders.md` describe calibrated vs provisional authority.

**Fix.** Use the step-2 rewrite; add Sync that `constantId` must match the calibrated catalog register and that a provisional value is never promoted to truth by this module.

## C-04 — Medium — missing unit/scale in domain helpers

**Evidence.** `engine/bees.ts:357` `pollinationContribution` returns `healthPct * population` (dimensionless score) but says only "Returns pollination contribution score"; `engine/care.ts:548` `daysSince` returns `number | null` with no clock basis; `core/units.ts:123` `tonnesToKilograms` uses an exact 1000 factor with no authority statement.

**Fix.** Apply the step-2 rewrites. State "dimensionless" for the bee score, `core/calendar.ts` yearIndex/day basis and null-on-missing for `daysSince`, and the exact 1000 kg/t factor plus `CANONICAL_UNITS` mass ownership for `tonnesToKilograms`.

## C-05 — Low — parseRulesetId backlink

**Evidence.** `engine/run-config.ts:98` has no adjacent `@lat:`; `lat.md/architecture.md:29` names `parseRulesetId` as the ruleset gate, and `lat.md/design-decisions.md#Realism behind data presence` links the same symbol in prose.

**Fix.** Add `// @lat: [[architecture#Architecture#Rulesets and comparability]]` immediately above the declaration in the same pass that enriches its comment. Do not relocate the `STANDARD_SPATIAL` or other neighbouring backlinks.

## C-06 — Info — do-not-touch set

**Evidence.** `core/money.ts:8-13` has Purpose/Owner/Sync; `core/errors.ts:1-19` has the throw-kind convention and a Sync line; `engine/tick.ts:20-25` states owner and comparability sync; `tools/tool-codes.ts` and `engine/finance-system.ts` anchor comments were confirmed present.

**Fix.** None. Leave these comments unchanged; step 3 of the prompt requires it.

## Blockers

- `bun` missing → `bun run lint`, `bun run types`, `bun run check` not executed. Direct `tsc --noEmit` and `biome check` were run as read-only equivalents (both exit 0).
- No runtime probe of comment behavior was attempted; comment text cannot change behavior, and no source was edited.
