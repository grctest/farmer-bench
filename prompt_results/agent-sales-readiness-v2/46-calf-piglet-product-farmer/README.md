# Calf-piglet-product farmer — readiness audit

Audit lens: catalog product coverage for young stock (beef-calf and piglet).

- Prompt: `prompts/sales-prompts/46-calf-piglet-product-farmer.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.
- Source tree: `src/farmbench`; docs: non-test `lat.md/*.md` + `README.md`.

## Overall verdict

**Partially functional.**

- **Technical support:** the young-stock product sale loop is live. Both `beef-calf` and `piglet` are real catalog rows; `speciesForLivestockProduct` maps each to its herd; `gradeMultiplier` feeds the settled revenue; `sellLivestockProduct` posts cash/receivables and removes the sold inventory (and live head only for a matching cull product).
- **Economic result:** coverage is asymmetric. `piglet` is missing from the residue-test product sets and from the meat-processing input lists that `beef-calf` belongs to, so piglet sales carry less food-safety scrutiny and cannot be processed like beef-calf.

## Prompt premise correction

The prompt's premise that "beef-calf exists but no piglet product" is **stale**: `src/farmbench/catalog/data/products/livestock.json:130-145` contains a `piglet` row and `speciesForLivestockProduct('piglet')` returns `swine`. No missing-product finding is raised.

## Findings at a glance

Critical 0 · High 0 · Medium 2 · Low 2 -> 3. See [findings-and-fixes.md](findings-and-fixes.md).

## Enhancement pass

Verdict unchanged: **Partially functional** (same asymmetric piglet coverage; no re-grade warranted). Counts: confirmed 3, corrected 1 (F46-4 also covers the dead `weaned_lamb` alias), invalidated 0, new 1 (NEW-01: `process_livestock` description omits the supported `piglet` product). Runtime not re-probed.

## Documents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-catalog-lookup.md](stage-2-catalog-lookup.md)
- [stage-3-species-mapping.md](stage-3-species-mapping.md)
- [stage-4-grade-outcome.md](stage-4-grade-outcome.md)
- [stage-5-sale-call.md](stage-5-sale-call.md)
- [stage-6-animal-mutation.md](stage-6-animal-mutation.md)
- [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
