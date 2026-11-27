# Findings and fixes — determinism and comparability guard

Severity-ranked, proposals only. No repository file was changed.

## F1 — MEDIUM — locale-dependent tie-break in `rankVarietiesCanonical`

**Evidence (source-verified):** `src/farmbench/engine/varieties.ts:320-326` sorts with `left.id.localeCompare(right.id)` inside the function named `rankVarietiesCanonical`. `src/farmbench/core/canonical.ts:170-181` (`compareCodeUnits`) explicitly says never to use `localeCompare` for anything reaching hashes, prompts, transcripts, bundles or leaderboards, because ICU/locale configuration varies by host. The helper is used at `src/farmbench/tools/registry-work-order-planting.ts:1297` to build `data.rankedVarieties` in a planting tool result; tool payloads are bounded/digested by `dispatcher.ts#boundToolResultData` (`:887`) and recorded in the transcript (`:894-900`). Ties on `expectedYieldFactor` therefore produce host-dependent ordering in an agent-visible payload and its digest. Whole-run `canonicalHash(state)` and golden hashes are unaffected — `bun run golden` EXIT=0 (runtime-probed).

**Exact fix:** in `src/farmbench/engine/varieties.ts`, import `compareCodeUnits` from `../core/canonical.ts` and replace the tie-break with `compareCodeUnits(left.id, right.id)`. Add a fixed-seed unit assertion (two varieties with identical `expectedYieldFactor`, ids `a-10`/`a-2`) to `tests/unit/entity-readiness/crops-corn-early.test.ts` (already imports `rankVarietiesCanonical` at line 33) checking `id` order is `a-10` before `a-2` under UTF-16 code units. Do not change any calibrated yield factor.

## F2 — MEDIUM — default CLI seed is non-deterministic

**Evidence (source-verified):** `src/farmbench/settings.ts:76-81` returns `randomUUID()` unless `seedMode === 'fixed'` (fallback `'1'`). `lat.md/code-quality-improvements.md:50` records deterministic-by-default seeding as not applied and links this exact function. A run given `--seed 1` is reproducible (the runtime probes used it), but an operator who omits the seed cannot compare two runs.

**Exact fix:** change `resolveSeed`'s default path to return the `fallback` (i.e. seed `1`) and require an explicit `seedMode: 'random'` for `randomUUID()`. Update `src/farmbench/settings.ts` tests and `lat.md/code-quality-improvements.md:50` to record the change. This alters CLI defaults, so it needs an explicit operator decision before implementation — flagged here rather than assumed.

## F3 — LOW — sampled event dates did not trigger under realistic annual probabilities

**Evidence (runtime-probed):** at `pYear = 0.999`, `rollEvents('1', d, 'evening', pYear, 0)` triggered no events on days 1/30/90/180/270/365 in either run, because `pTick = 1-(1-pYear)^(1/1460)` (`events.ts:136`) is ~0.0047 per tick and the sampled dates are sparse. The per-date event stream draws were nonetheless byte-identical across runs.

**Exact fix:** none required — this is a probe-design limitation, not a code defect. For a future comparability check, sample `rollEvents` across all 1,460 ticks with the calendar probability from `catalog/data/events/events.json` rather than six dates, and compare the resulting `(day, eventId)` series. No fixture or calibrated probability should be changed to make events fire.

## F4 — MEDIUM — aggregate gate is red, so comparability is not machine-enforced end to end

**Evidence (runtime-probed):** `bun run check` EXIT=1 at `file-size` (stale baselines `scripts/file-size-baseline.json:301-302`), and `bun run cycles` EXIT=1 (71-module engine SCC). Golden and reference checks are green individually. `lat.md/code-quality-improvements.md:33` claims all gates green.

**Exact fix:** refresh the two file-size baselines and repair the runtime cycle per architecture audit F1/F2, then re-run the full chain. Do not update `tests/golden/**` or the reference-year baseline to work around an unrelated red gate.
