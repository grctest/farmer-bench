# Named-constants extraction — v2 read-only audit (index)

Analysis-only deliverable for the `05-named-constants-extraction` prompt,
written to `code-quality-v2/named-constants-extraction/` per the output-root
override. **No repository file was edited**: every proposed extraction is
described as text (file, symbol, literal, before/after, evidence) in
`findings-and-fixes.md`. Nothing was written to `code-quality/`.

## Scope

Module-by-module audit of `src/farmbench/**` for meaningful numeric/string
literals, verified against all non-test `lat.md/*.md`, `README.md` and
`CONTRIBUTING.md`. Rule: extract only into the module that owns the rule;
never invent, round, relocate or merge calibrated/frozen values; keep
`estimate`/`low` catalog provenance intact. Prior audit output was used only
as a light cross-check; all findings here were re-verified against current
source with fresh reads/greps. No live model provider; no state-changing run.

## Documents

| Document | Contents |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings (exact file/symbol, before/after, evidence), in-scope vs out-of-scope blockers, fix order. |
| [step1-find-meaningful-literals.md](step1-find-meaningful-literals.md) | §3 step 1 — literal inventory with verified file:line. |
| [step2-check-existing-owner.md](step2-check-existing-owner.md) | §3 step 2 — existing owners and call sites that bypass them. |
| [step3-extract-in-place.md](step3-extract-in-place.md) | §3 step 3 — proposed in-place extractions with Purpose/Owner/Sync (not applied). |
| [step4-keep-frozen-values-frozen.md](step4-keep-frozen-values-frozen.md) | §3 step 4 — frozen values and guardrails against drift. |
| [step5-update-documentation.md](step5-update-documentation.md) | §3 step 5 — proposed `@lat:` backlinks and narrow symbol links. |
| [step6-validation.md](step6-validation.md) | §3 step 6 — raw command outputs (validation doc); records which gates failed. |

## Top-line result

0 Critical, **3 High** (NCE-01 calendar literals, NCE-02 tick/phase literals,
NCE-03 duplicated sprayer envelope), **4 Medium** (NCE-04 absolute-day,
NCE-05 apiary gates, NCE-06 apiary-quality bands, NCE-07 prose drift),
**3 Low** (NCE-08 stray `agronomy.ts.new`, NCE-09 comment enrichment,
NCE-10 mixed named/inline use), **2 Info** (NCE-11/12 verified-fixed items).

Main conclusion: the prior findings were **partially** implemented — owner
modules (`core/calendar.ts`, `engine/weather.ts`, `engine/credit.ts`,
`engine/bees-mite-constants.ts`, `grid-tick.ts`) were enriched, but most
cross-module call sites still inline the frozen values. The clearest remaining
gap is the duplicated sprayer hard envelope in `application-constraints.ts`,
which already disagrees on wind (`25` soft vs `40` hard).

Validation: `bun run lint`, `types`, `check`, `reference:check` and `lat check`
all failed for environment reasons (transient filesystem EIO / missing `lat`
CLI / no diagnostics), documented verbatim in `step6-validation.md`. No file
was changed to make any check pass.
