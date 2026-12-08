# Catalog-provenance-register farmer

Audit lens: **unsourced or untagged constants cannot reach a published run**.

## Overall verdict

**Partially functional.** The registers, their row validators, the provenance hash and its
binding into `hashCatalogBundle` are all live. What is missing is the link from *catalog
values actually used by a run* to the registers: an untagged price constant is never
rejected, because every check iterates the register (or a hand-maintained required-id list)
rather than the constants the catalog exposes.

## Technical result

- Source and provisional registers are declared and validated (`loader.ts:339`,
  `source-register.ts:1646`, `provisional.ts:939`).
- `hashCatalogProvenance()` hashes both registers plus `REQUIRED_SOURCE_CONSTANT_IDS` and is
  folded into `hashCatalogBundle` (`loader.ts:329-335`, `loader.ts:435`).
- `buildCatalogBundle` fails when a member of `REQUIRED_SOURCE_CONSTANT_IDS` is absent from
  the source register (`loader.ts:340-348`).
- A season report refuses to be written when its stored provenance string differs from the
  current register hash (`reports.ts:331-335`).
- No code maps a catalog constant to a register id. Adding a price to a catalog without
  tagging it changes `bundle.hash` but leaves `provenance` unchanged, so nothing blocks it.

## Economic result

Not assessed. This lens audits constant sourcing/tagging, not profitability. No fixed-seed
season was executed (no dispatcher probe authorized), so no economic result is claimed.

## Evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days
  (shared brief). The prompt suggests `--seed 1` for a hypothetical probe; none was run.
- Runtime: **not re-probed**. Evidence is source-verified and committed-artifact only.
- No source, test, catalog, config or `lat.md` file was modified.

## Stage index

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Bundle build | [stage-2-bundle-build.md](stage-2-bundle-build.md) | Functional |
| 3 | Source register check | [stage-3-source-register-check.md](stage-3-source-register-check.md) | Functional (register only) |
| 4 | Provisional register check | [stage-4-provisional-register-check.md](stage-4-provisional-register-check.md) | Partially functional |
| 5 | Hash binding | [stage-5-hash-binding.md](stage-5-hash-binding.md) | Partially functional |
| 6 | Untagged probe | [stage-6-untagged-probe.md](stage-6-untagged-probe.md) | Not functional |
| 7 | Publication attempt | [stage-7-publication-attempt.md](stage-7-publication-attempt.md) | Partially functional |
| 8 | Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 3 Medium, 1 Low. Verification
notes and rg queries are in [verification.md](verification.md).

## Enhancement pass

Original verdict -> enhanced verdict: Partially functional -> Partially functional.
Re-verified against current source: 5 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Low), 0 superseded. Line references were re-checked: `assertProvisionalCoverage` is at `provisional.ts:965` (the README's `:939` cites the adjacent `assertProvisionalRegister`, still valid). No dispatcher probe was authorized; runtime not re-probed.
