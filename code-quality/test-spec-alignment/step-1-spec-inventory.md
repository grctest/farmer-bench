# Step 1 — Spec inventory

Enumerates every enforced leaf section under `lat.md/tests/**` and checks the two structural
obligations from `.agents/skills/lat-md/SKILL.md:38-40,62,151-186`: a leading paragraph on every
section, ≤250 characters excluding `[[wiki links]]`, saying what the test verifies and why.

## 1.1 Inventory

All 18 files under `lat.md/tests/` carry the enforced frontmatter (`lat.md/tests/tests.md:1-21`
is the index; every other suite file has `require-code-mention: true` at lines 1–4). Mechanical
heading scan (`^# `, `^## `, `^### `):

| Spec file | `#` H1 | `##` H2 | `###` H3 | Leaves (H2 without H3 + H3) | `Covers [[tests/…]]` lines |
|---|---:|---:|---:|---:|---:|
| `tests/golden.md` | 1 | 2 | 0 | 2 | 2 |
| `tests/integration.md` | 1 | 1 | 0 | 1 | 1 |
| `tests/property-core.md` | 1 | 3 | 0 | 3 | 3 |
| `tests/property-engine.md` | 1 | 18 | 0 | 18 | 18 |
| `tests/unit.md` | 1 | 12 | 0 | 12 | 12 |
| `tests/unit-catalog.md` | 1 | 23 | 0 | 23 | 23 |
| `tests/unit-cli.md` | 1 | 2 | 0 | 2 | 2 |
| `tests/unit-core.md` | 1 | 10 | 0 | 10 | 10 |
| `tests/unit-engine.md` | 1 | 506 | 5 | 509 | 504 |
| `tests/unit-persistence.md` | 1 | 12 | 0 | 12 | 12 |
| `tests/unit-providers.md` | 1 | 25 | 0 | 25 | 25 |
| `tests/unit-runner.md` | 1 | 77 | 0 | 77 | 77 |
| `tests/unit-scoring.md` | 1 | 3 | 0 | 3 | 3 |
| `tests/unit-scripts.md` | 1 | 6 | 0 | 6 | 6 |
| `tests/unit-season.md` | 1 | 10 | 0 | 10 | 10 |
| `tests/unit-tools.md` | 1 | 52 | 0 | 52 | 52 |
| `tests/unit-validity.md` | 1 | 12 | 0 | 12 | 12 |
| `tests/tests.md` (index) | 1 | 0 | 0 | 0 | 0 |
| **Total** | 18 | **774** | **5** | **777** | **772** |

The 5 `###` leaves live at `lat.md/tests/unit-engine.md:1555` (Machine breakdown names its
recovery tools), `:1559` (Proposed orders name activation), `:1567` (Pregnancy check), `:1571`
(Vet visit), `:1575` (Assisted birth). Their two parents (`:1551` Work order recovery alerts and
`:1563` Livestock fee postings keep cash consistent with the ledger) deliberately have no
`Covers` line — that explains `506 H2` vs `504 Covers` and is correct structure, not a gap.

All 772 `Covers [[tests/…]]` wiki links point to files that exist (0 dangling spec→code links);
the 5 `###` leaves are referenced from code instead of carrying a `Covers` line.

## 1.2 Leading-paragraph validation

Scanned every `#`/`##`/`###` block: extract the first non-empty paragraph after the heading,
strip `[[...]]`, measure length.

- **1 violation:** `lat.md/tests/unit-engine.md:1915` "P0 contract integrity" — **321 characters**
  (limit 250). Text at `:1917`:
  `Verifies P0 contract integrity: forged floor/basis terms are clamped and reported; calibrated roll/cancel fees resist caller overrides; shortfalls write a buyer-default marker and buyback payable; appeals require corroborated evidence; force-majeure filing and reads share recorded state; scale shrink is not a shortfall.`
  This alone makes `lat check` fail (SKILL.md:208). Proposed ≤250 rewrite is in
  [step-5](step-5-keep-descriptions-truthful.md) and finding **F-05**.
- 0 sections with a missing/empty leading paragraph.
- All other leading paragraphs ≤250; the "Verifies X: …" form is used consistently and does
  state what the test verifies and why (with the drift exceptions in step 5).

## 1.3 Template-literal artifacts and malformed headings

Three descriptions embed un-interpolated `${…}` fragments — they read as generator residue and
carry no meaning for a reviewer (finding **F-08**):

| Location | Artifact |
|---|---|
| `lat.md/tests/unit.md:41` | `…; ${f} matches ${re.source}: false.` |
| `lat.md/tests/unit-runner.md:305` | `…, 3 days, ${executionPath} path: ticks === days * 4; …` |
| `lat.md/tests/unit-persistence.md:65` | `…; migrates schema version ${version} and backfills its snapshot.` |

Headings with corrupted or empty content (finding **F-09**):

- `lat.md/tests/unit-engine.md:807` `## / chains data, walking and season orchestration` (leading `/`)
- `lat.md/tests/unit-engine.md:1945` `## / action-tool execution` (leading `/`)
- Empty `()` suffixes: 24 headings — `unit-engine.md:2589,2595,2601,2607,2613,2619`;
  `unit-runner.md:165`; `unit-tools.md:51,57,63,69,75,81,87,165,171,177,183,189,195,201,207,213,219`.
  These mirror literal `()` in the test `describe(...)` names, so the link is truthful but the
  public section name is not informative.
- `§B…` / `§E…` headings (`unit-engine.md:1005-1053`, `unit-tools.md:267-291`) are deliberate
  plan-section labels, not corruption; they are left alone.

## 1.4 Conclusion for step 1

The inventory is structurally complete: 777 enforced leaves, all described, all with a
`Covers` link (except the 5 `###` leaves, which are referenced from code instead). One hard
`lat check` violation (overlong paragraph) and 20 cosmetic truthfulness defects are proposed
for repair; no spec is proposed for deletion.
