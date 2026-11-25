# Step 5 — Update documentation (proposed, not applied)

Design-doc grounding already present: `lat.md/core-primitives.md#Calendar`
names the calendar owners; `lat.md/simulation#Absolute day and horizons` names
the canonical helper; `lat.md/design-decisions` covers hash/comparability
order; `lat.md/error-model` covers closed code sets; `lat.md/livestock.md#Apiary`
covers provisional apiary rules. No `lat.md/` file needs a *new* concept — only
narrow symbol links where a constant becomes an anchor.

## Existing backlinks (verified, keep)

- `core/calendar.ts:1` `// @lat: [[core-primitives#Core primitives#Calendar]]`
- `core/calendar.ts:87` `// @lat: [[simulation#Simulation core#Absolute day and horizons]]`
- `engine/spatial/grid-tick.ts:114` `// @lat: [[spatial-realism#Spatial realism#Grid snapshots]]`
- `engine/bees-mite-constants.ts:3` `// @lat: [[livestock#Livestock and apiary#Apiary]]`
  — target verified present at `lat.md/livestock.md:19` (`## Apiary`).
- Doc-side symbol links in `lat.md/*.md` (e.g. `[[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]]`) already resolve to named symbols; no re-inline proposed.

## Proposed additions (text only)

| Where | Proposed link / comment | Why |
|---|---|---|
| `engine/credit.ts#CREDIT_RATING_CUTOFFS` (`:340`) | `// @lat: [[finance#Finance and capital#Credit and debt]]` + a narrow `[[src/farmbench/engine/credit.ts#CREDIT_RATING_CUTOFFS]]` in `lat.md/finance.md` | Provisional rating anchors now have one owner; make it discoverable and mark it distinct from `CALIBRATED_LENDERS` |
| `engine/application-constraints.ts#SPRAYER_SETUP_HARD_BOUNDS` (new, NCE-03) | `// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]` | Ties the shared hard envelope to the label authority; document that wind soft/hard rules are distinct |
| `engine/bees.ts` new apiary alert constants (NCE-05) | `// @lat: [[livestock#Livestock and apiary#Apiary]]` on the group, not on each constant | Keeps backlink count low while anchoring the rule family |
| `engine/apiary-quality.ts` new provisional bands (NCE-06) | narrow `[[src/farmbench/engine/apiary-quality.ts#HONEY_STORAGE_HEAT_LOSS_CAP_PCT]]` etc. in `lat.md/livestock.md#Apiary` | Surface estimate/low status without promoting to truth |
| `engine/water-rights.ts#absoluteDay` (`:570`) | enrich comment (NCE-04) and add `// @lat: [[land-water#Land, leases, and water#Irrigation hazards and frost]]` | Makes the one-based coordinate explicit so no caller silently switches to `absoluteRunDay` |
| `engine/bees-mite-constants.ts:1-4` | full Purpose/Owner/Sync (NCE-09), keep the existing `@lat:` | `CONTRIBUTING.md#Documentation comments` requires enrichment, not a paraphrase |

## Validation caveat

`lat check` returned only `Check failed` with no diagnostics, and `lat locate`
returned "No sections matching query" in this environment, so link validity
could not be machine-confirmed here. The `bees-mite-constants.ts` target was
confirmed by reading `lat.md/livestock.md:19` directly. Any implementation must
re-run `lat check` after adding links and fix any reported diagnostics.
