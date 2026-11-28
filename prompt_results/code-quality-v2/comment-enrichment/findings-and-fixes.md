# Findings and fixes — comment enrichment (analysis only)

Severity-ranked from a fresh read of current source on 2026-11-28. No source, test, config, `lat.md/`, README, golden catalog value or generated file was edited; every fix is a proposed comment rewrite for a later, separately authorized pass.

| ID | Severity | Status | Finding |
|---|---|---|---|
| C-01 | High | Open | 1,085 name-restatement JSDoc candidates remain (11,251 blocks / 618 files); triage explicitly not applied. |
| C-02 | High | Open | `engine/clock.ts:19` `PHASE_WINDOWS` omits hour-vs-round units and sync owner. |
| C-03 | Medium | **Partially resolved** | `ProvisionalEstimate` gained `unit`/`sourceId`/`limitation` and the register comment is enriched, but `provisional` still has `/** Provisional. */`. |
| C-04 | Medium | Open | `pollinationContribution`, `daysSince`, `tonnesToKilograms` state no unit/scale or consumer. |
| C-05 | Low | **Partially resolved** | `parseRulesetId` comment is now enriched; the adjacent `@lat:` is still missing. |
| C-06 | Info | Open by design | Anchor comments already carry intent — do not rewrite. |

## Previously reported, now fixed

- **C-05 comment half** — `src/farmbench/engine/run-config.ts:90-97` now has a full Purpose / Owner / Sync block. The "comment merely restates" part no longer reproduces; only the missing backlink remains. [source-verified]
- **C-03 partial** — `catalog/provisional.ts:6-18,26-45` now has explicit unit/source/limitation fields and an intent-bearing `PROVISIONAL_REGISTER` comment; the bare helper comment still reproduces. [source-verified]

## C-01 — High — 1,085 candidates

**Evidence [runtime-probed].** Scan of 618 files / 11,251 JSDoc blocks with a name-equivalence heuristic; counts are a ceiling. Verbatim restatements confirmed [source-verified]: `catalog/provisional.ts:25`, `cli/commands/replay.ts:75`, `cli/commands/report.ts:1,6`, `engine/crop-quality.ts:37,42`, `engine/care.ts:547`, `engine/clock.ts:19`. `lat.md/code-quality-improvements.md:51` records the triage as not applied [committed-artifact].

**Fix.** Apply [step-2-enrich-in-place.md](step-2-enrich-in-place.md) first, then work remaining candidates module by module in the same three-field shape; never delete a comment (`CONTRIBUTING.md:36`). Prioritize money, units, calendar and result-code helpers.

## C-02 — High — PHASE_WINDOWS units

**Evidence [source-verified].** `clock.ts:19-58`: hour fields and `maxRounds` coexist; `MAX_ROUNDS_PER_DAY` sums rounds plus `MAX_REFLECTION_ROUNDS = 3`. `lat.md/simulation.md` ties `maxRounds` to dispatcher rounds.

**Fix.** Rewrite per step 2: Purpose (clock + round budget), Owner (`engine/clock.ts`), Sync (hours `[0,24)` with night wrap; rounds must track `maxRoundsForPhase`). Do not change values.

## C-03 — Medium — provisional provenance

**Evidence [source-verified].** `catalog/provisional.ts:25` still `/** Provisional. */`; `:6-18` now has `unit`/`sourceId`/`limitation`; `PROVISIONAL_REGISTER` comment at `:28-32` carries intent.

**Fix.** Expand the helper comment to warn that `estimate`/`low` values keep their provenance block and are never promoted to truth; keep the new fields documented.

## C-04 — Medium — missing units

**Evidence [source-verified].** `bees.ts:356-358`, `care.ts:547`, `units.ts:122-124`.

**Fix.** Apply step-2 rewrites: dimensionless bee score; crop-year coordinates and null-on-missing for `daysSince`; exact 1000 kg/t factor for `tonnesToKilograms`.

## C-05 — Low — parseRulesetId backlink

**Evidence [source-verified].** `run-config.ts:90-98` has no `// @lat:`; `lat.md/architecture.md` names `parseRulesetId` in the ruleset paragraph.

**Fix (proposed).** `// @lat: [[architecture#Architecture#Rulesets and comparability]]` above `:98`; do not relocate neighbouring backlinks.

## C-06 — Info — do-not-touch set

**Evidence [source-verified].** `Money`, `ERROR_CODES`, `CANONICAL_TOOL_ERROR_CODES`, `CANONICAL_SYSTEM_ORDER`, `createFinanceSystem`, `buildObservation` all carry Purpose/Owner/Sync blocks. **Fix:** none.
