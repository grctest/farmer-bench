# Step 3 — Fix missing links (PROPOSED only)

Every item below is a **proposed** spec/backlink edit for a later, separate implementation
request. Nothing here was applied to `lat.md/` or `tests/`. Where the prompt says "add",
"move" or "place", this document records the exact file, symbol, text and evidence.

## 3.1 Add 5 missing spec sections for dangling code references (finding F-01)

Each test group below already carries a `// @lat:` comment immediately above its `describe`;
the referenced section simply does not exist. Per SKILL.md:184-186 the correct remedy is to add
a leaf section, not to delete or retarget the test. Proposed insertions (all leading paragraphs
≤250 characters; `Covers` counts verified by counting `test(` calls in each describe):

**A. `lat.md/tests/unit-engine.md` — insert after the existing
`## wave I …` neighbours (locate by `grep -n 'wave I'`: currently none).**

```markdown
## wave I certification and program fixes

Verifies wave I certification fixes: organic certification has a reachable one-season transitional profile, and the related program actions settle through the public tool surface.

Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 6 tests.

## wave I ecosystem and finance tool fixes

Verifies wave I ecosystem and finance fixes: cancelling an enrollment posts a permanence clawback and the associated finance/program state stays consistent.

Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 4 tests.

## wave I engine wiring fixes

Verifies wave I engine wiring: drying regrades a high-moisture lot for direct engine callers and the downstream read paths agree with the dispatcher path.

Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 2 tests.
```

These three headings are byte-for-byte the targets at
`tests/unit/engine/wave-i-certifications-programs.test.ts:46,257,444`, so no code edit is needed.

**B. `lat.md/tests/unit-engine.md` — add:**

```markdown
## Livestock environmental seams

Verifies W6 livestock environmental seams: thermal indices are calibrated and agree with the live bands, and the environmental stress flags agree across the engine and observation paths.

Covers [[tests/unit/engine/w6-livestock-environment.test.ts]] with 11 tests.
```

Target must be `unit-engine#Livestock environmental seams` (the existing short-form ref at
`tests/unit/engine/w6-livestock-environment.test.ts:41`). Optionally propose retargeting that
one comment to `unit-engine#Engine unit tests#Livestock environmental seams` in the same change
to restore canonical form (see 3.2). The describe is named `W6 livestock environmental seams`
(`:42`); adding the heading without the `W6 ` prefix keeps the spec link valid.

**C. `lat.md/tests/unit-tools.md` — add:**

```markdown
## p0 land integrity

Verifies p0 land integrity: sell_land ignores caller price and basis and settles from the engine quote, and auction bid paths keep caller-controlled terms from changing settlement.

Covers [[tests/unit/tools/p0-land-integrity.test.ts]] with 6 tests.
```

Target is `unit-tools#Tool unit tests#p0 land integrity`, referenced at
`tests/unit/tools/p0-land-integrity.test.ts:106`.

Ordering proposal: append A/B to the end of `unit-engine.md` before the final blank line
(file currently ends at `:3071`) and C to the end of `unit-tools.md` (`:319`), so existing
section ids and line anchors are not perturbed. After insertion, re-run the heading scan: the
5 dangling targets must each resolve to exactly one new leaf, and the new leaves must each have
exactly one code reference (already present).

## 3.2 Normalize 34 non-canonical short-form references (finding F-04)

The documented short form (`.agents/skills/lat-md/SKILL.md:74-79`) is `file#Heading#SubHeading`;
all other 743 refs use `file#Engine unit tests#<Leaf>`. Proposed mechanical rewrite (comment
text only, no assertions touched):

| File:line | Current | Proposed |
|---|---|---|
| `tests/unit/engine/advanced-reproduction.test.ts:36` | `unit-engine#Advanced reproduction` | `unit-engine#Engine unit tests#Advanced reproduction` |
| `tests/unit/engine/consultation.test.ts:43` | `unit-engine#Professional consultations` | `unit-engine#Engine unit tests#Professional consultations` |
| `tests/unit/engine/emergency-response.test.ts:38` | `unit-engine#Emergency response playbooks` | `unit-engine#Engine unit tests#Emergency response playbooks` |
| `tests/unit/engine/farm-plan.test.ts:34` | `unit-engine#Whole-farm planning and budgeting` | `unit-engine#Engine unit tests#Whole-farm planning and budgeting` |
| `tests/unit/engine/farm-security.test.ts:44` | `unit-engine#Farm security` | `unit-engine#Engine unit tests#Farm security` |
| `tests/unit/engine/forage.test.ts:101` | `unit-engine#Forage enterprise` | `unit-engine#Engine unit tests#Forage enterprise` |
| `tests/unit/engine/greenhouse-climate.test.ts:57` | `unit-engine#Greenhouse climate and IPM` | `unit-engine#Engine unit tests#Greenhouse climate and IPM` |
| `tests/unit/engine/harvest-logistics.test.ts:21` | `unit-engine#Harvest logistics` | `unit-engine#Engine unit tests#Harvest logistics` |
| `tests/unit/engine/herd-health-programme.test.ts:30` | `unit-engine#Preventive herd health` | `unit-engine#Engine unit tests#Preventive herd health` |
| `tests/unit/engine/herd-work.test.ts:25` | `unit-engine#Herd-work days` | `unit-engine#Engine unit tests#Herd-work days` |
| `tests/unit/engine/imagery.test.ts:60` | `unit-engine#Precision imagery and decision support` | `unit-engine#Engine unit tests#Precision imagery and decision support` |
| `tests/unit/engine/intercropping.test.ts:38` | `unit-engine#Intercropping and polyculture` | `unit-engine#Engine unit tests#Intercropping and polyculture` |
| `tests/unit/engine/land-enterprises.test.ts:30` | `unit-engine#Reconsidered land enterprises` | `unit-engine#Engine unit tests#Reconsidered land enterprises` |
| `tests/unit/engine/letters.test.ts:60` | `unit-engine#Physical letters and light triage` | `unit-engine#Engine unit tests#Physical letters and light triage` |
| `tests/unit/engine/manure-storage.test.ts:55` | `unit-engine#Manure storage and valorization` | `unit-engine#Engine unit tests#Manure storage and valorization` |
| `tests/unit/engine/market-rhythm.test.ts:30` | `unit-engine#Market report rhythm` | `unit-engine#Engine unit tests#Market report rhythm` |
| `tests/unit/engine/operations-log.test.ts:39` | `unit-engine#Records and logbooks` | `unit-engine#Engine unit tests#Records and logbooks` |
| `tests/unit/engine/perennial-blocks.test.ts:73` | `unit-engine#Orchard and perennial husbandry` | `unit-engine#Engine unit tests#Orchard and perennial husbandry` |
| `tests/unit/engine/poultry.test.ts:74` | `unit-engine#Poultry lifecycle and hatchery` | `unit-engine#Engine unit tests#Poultry lifecycle and hatchery` |
| `tests/unit/engine/predation.test.ts:47` | `unit-engine#Predation and barn hygiene` | `unit-engine#Engine unit tests#Predation and barn hygiene` |
| `tests/unit/engine/shop.test.ts:23` | `unit-engine#Shop, parts and preventive maintenance` | `unit-engine#Engine unit tests#Shop, parts and preventive maintenance` |
| `tests/unit/engine/soil-amendments.test.ts:36` | `unit-engine#Soil amendments and biologicals` | `unit-engine#Engine unit tests#Soil amendments and biologicals` |
| `tests/unit/engine/species-husbandry.test.ts:35` | `unit-engine#Species-specific husbandry` | `unit-engine#Engine unit tests#Species-specific husbandry` |
| `tests/unit/engine/sprayer-hygiene.test.ts:75` | `unit-engine#Sprayer hygiene and changeover` | `unit-engine#Engine unit tests#Sprayer hygiene and changeover` |
| `tests/unit/engine/value-added-processing.test.ts:50` | `unit-engine#Value-added processing` | `unit-engine#Engine unit tests#Value-added processing` |
| `tests/unit/engine/water-operations.test.ts:26` | `unit-engine#Water operations` | `unit-engine#Engine unit tests#Water operations` |
| `tests/unit/engine/work-windows.test.ts:28` | `unit-engine#Weather work windows` | `unit-engine#Engine unit tests#Weather work windows` |
| `tests/unit/engine/worker-performance.test.ts:73` | `unit-engine#Worker performance feedback` | `unit-engine#Engine unit tests#Worker performance feedback` |
| `tests/unit/engine/workforce.test.ts:62` | `unit-engine#Worker skill, authority, and standing rosters` | `unit-engine#Engine unit tests#Worker skill, authority, and standing rosters` |
| `tests/unit/engine/work-order-recovery-alerts.test.ts:26` | `unit-engine#Work order recovery alerts#Machine breakdown names its recovery tools` | `unit-engine#Engine unit tests#Work order recovery alerts#Machine breakdown names its recovery tools` |
| `tests/unit/engine/work-order-recovery-alerts.test.ts:46` | `unit-engine#Work order recovery alerts#Proposed orders name activation` | `unit-engine#Engine unit tests#Work order recovery alerts#Proposed orders name activation` |
| `tests/unit/engine/livestock-husbandry-cash.test.ts:45` | `unit-engine#Livestock fee postings keep cash consistent with the ledger#Pregnancy check` | `unit-engine#Engine unit tests#Livestock fee postings keep cash consistent with the ledger#Pregnancy check` |
| `tests/unit/engine/livestock-husbandry-cash.test.ts:60` | `…#Vet visit` | `unit-engine#Engine unit tests#Livestock fee postings keep cash consistent with the ledger#Vet visit` |
| `tests/unit/engine/livestock-husbandry-cash.test.ts:77` | `…#Assisted birth` | `unit-engine#Engine unit tests#Livestock fee postings keep cash consistent with the ledger#Assisted birth` |

Cross-document backlinks (e.g. `crops#Forage enterprise` at `forage.test.ts:100`) must be
**preserved verbatim** — they are additional domain links, not duplicates of the test-spec
mention. Do not replace them; insert the canonical test-spec ref alongside if a second ref is
desired, but note that `require-code-mention` requires exactly one ref *per section*, and the
cross-doc target is a different section, so keeping one of each is correct.

## 3.3 Backfill 85 unlinked test files (finding F-02) — policy, not bulk edits

235 test groups across 85 files have no spec and no `@lat:` comment (full list in F-02). Adding
235 spec sections in one change would flood `lat.md/tests/unit-engine.md` (already 3,071 lines)
and duplicate domain docs that already describe these behaviors (`agent-readiness.md`,
`testing-readiness.md`, `weather.md`, etc.). Proposed triage:

1. **Priority 1 — failing/uncovered groups first.** `tests/unit/agent-readiness-v2-crossfile.test.ts`
   (11 describes, one failing test at `:56`) and `tests/unit/engine/agent-readiness-v2-crossfile.test.ts`
   (12 describes): add one leaf per describe under `lat.md/tests/unit-engine.md` (or a new
   `lat.md/tests/unit-agent-readiness.md` registered in `tests.md`) and one `// @lat:` above each.
2. **Priority 2 — behaviourally distinct groups** (`v3-finance-wiring`, `w2-soil-water-nutrient-physics`,
   `root-crop-disease-fixes`, `caveat-fixes`, `w9-environmental-externalities`, …): group related
   describes under a focused H2 with an H3 per test group, so each leaf gets its own ref.
3. **Priority 3 — duplicates of an existing spec.** If a group is provably covered by an existing
   leaf (same assertions), add the `@lat:` to its `describe` only after confirming the existing
   leaf still has exactly one ref; otherwise do not add a second ref to that leaf.
4. **Gate the reverse direction.** No `scripts/check-*-test*` exists (verified: no matching
   filename in `scripts/`), and `bun test` selects all suites, so nothing detects a new
   describe without a spec. Propose a new read-only CI check that lists `describe` blocks lacking
   an adjacent `@lat:`, initially as a warn-only baseline of 235, then ratcheted down.
5. No test or assertion is deleted; this audit adds governance only.

## 3.4 Conclusion for step 3

Five concrete spec insertions fix all dangling refs without touching test code; a mechanical
34-line comment normalization restores canonical ids; and a three-tier backfill policy plus a
new warn-only script closes the unlinked-group blind spot.
