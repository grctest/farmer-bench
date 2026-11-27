# Step 2 — Code coverage

Verify each enforced spec has exactly one `// @lat:` comment, placed at the covering test rather than at the top of the file.

## Runtime-probed counts

`grep -rho '@lat:' tests --include=*.ts | wc -l` → **884** references: `tests/unit` 860, `tests/property` 21, `tests/integration` 1, `tests/golden` 2. A Python scan resolved 862 distinct targets; 13 targets are referenced more than once.

All 13 duplicated targets are **non-test spec sections**, where the "exactly one" rule does not apply (e.g. `catalog-loaders#Catalog loaders#Calendar, crops, varieties` ×4, `machinery-labor#Machinery, labor, and stores#Machinery wear` ×4, `marketing-channels#Marketing channels#Specialty contracts` ×3). No duplicated target belongs to a `lat.md/tests/**` enforced leaf in the sampled scan.

## Source-verified placement

`tests/unit/engine/agronomy-environment-depth.test.ts:99,199,265,323,391,478,528` place comments immediately above the corresponding `test(...)` calls, matching `lat.md/tests/unit-engine.md:5-45`. `tests/unit/engine/livestock-husbandry-cash.test.ts:45,60,82` point at `unit-engine#…#Pregnancy check|Vet visit|Assisted birth`, which are `###` children of the `## Livestock fee postings keep cash consistent with the ledger` leaf at `lat.md/tests/unit-engine.md:1559`.

Both three-part (`unit-engine#Engine unit tests#spatial weather and climate regimes`) and two-part (`unit-engine#Worker performance feedback`) link forms are used. A tail-name scan showed all 513 `unit-engine.md` `##` leaves resolve to at least one code reference (two parents are covered only through their `###` children, which Lat counts via subsection backReferences).

## Enforcement gap (source-verified)

`node_modules/@lat.md/core/dist/cli/check.js:295-308` reads each document's frontmatter and executes `if (!fm.requireCodeMention) continue;` before enumerating leaf sections and checking `mentionedSections`. Because `lat.md/tests/unit-engine.md:1` has no frontmatter, its 513 leaves are **skipped** by this check: deleting every `@lat:` comment in that file would not produce a `lat check` error. This is the central coverage finding (F1).

`lat.md/testing.md:19` claims "Each top-level `describe` carries a `// @lat:` backlink"; the code shows references at individual `test` granularity as well, so the prose is imprecise but not behaviorally wrong (F4).

## Proposed changes

See [findings-and-fixes.md](findings-and-fixes.md) F1–F4.
