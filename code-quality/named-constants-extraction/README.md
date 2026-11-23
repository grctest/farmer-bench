# Named-constants extraction — read-only code-quality audit

Analysis-only deliverable for the `05-named-constants-extraction` code-quality
prompt. **No repository file was edited** — every proposed extraction is
documented as text in `findings-and-fixes.md` with exact file/symbol, literal,
proposed constant name, owning module, comment text, and concrete fix.

## Scope

Module-by-module audit of `src/farmbench/**` for numeric and string literals
that carry meaning (thresholds, tolerances, windows, units, result codes),
checked against the non-test `lat.md/` design docs, `README.md`, and
`CONTRIBUTING.md`. Grounding rule from the design docs: a literal is moved only
into the module that owns its rule; calibrated values, frozen comparability
values (hash order, system order, phase windows, catalog anchors), and
`estimate`/`low` catalog provenance are preserved exactly — never invented,
rounded, promoted, or relocated across an architecture boundary.

No live model provider was invoked; no fixed-seed simulation was used to
change state. Read-only validation commands only.

## Index

| Document | Contents |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with Evidence / Effect / Fix, summary table, recommended fix order, and validation evidence. |
| [step1-find-meaningful-literals.md](step1-find-meaningful-literals.md) | Step 1 of §3 — inventory of meaningful literals found, with file:line. |
| [step2-check-existing-owner.md](step2-check-existing-owner.md) | Step 2 of §3 — existing named owners found in domain modules and `lat.md/`, and where call sites bypass them. |
| [step3-extract-in-place.md](step3-extract-in-place.md) | Step 3 of §3 — proposed in-place extractions with Purpose/Owner/Sync comments (documented, not applied). |
| [step4-keep-frozen-values-frozen.md](step4-keep-frozen-values-frozen.md) | Step 4 of §3 — frozen values that must keep exact values and the guardrails against drift. |
| [step5-update-documentation.md](step5-update-documentation.md) | Step 5 of §3 — proposed `// @lat:` backlinks and narrow `src/...#CONSTANT` section links. |
| [step6-validation.md](step6-validation.md) | Step 6 of §3 — read-only command output proving values/behavior are unchanged. |

## Top-line result

8 findings: 2 High (F-01/02), 1 Medium-High (F-03), 3 Medium (F-04/05/06),
1 Medium-Low (F-07), 1 Info (F-08). See the summary table in
`findings-and-fixes.md` for exact severity per ID. `bun run types` and
`bun run reference:check` pass; `bun run lint`, `bun run check`, and `lat check`
fail for pre-existing environment reasons documented in `step6-validation.md`
(no source or `lat.md/` file was modified to make them pass).
