# Stage 3 - Hauling, composting and land return

## Verdict: fully functional (shared, out of MMP scope)

Hauling, composting and land return belong to the storage seam, not to the MMP.
For the MMP entity they matter only because manure application records are the
evidence attached to filings.

## Evidence matrix

| Gate | Subject | MMP relevance | Source | Evidence |
| --- | --- | --- | --- | --- |
| Executed | `haulManure`/`buildCompostPile`/`turnCompost`/`applyFinishedCompost` | none directly | `manure-storage.ts:742-1111` | source-verified |
| Effective | `apply_manure` records | attached to filings by id | `registry/compliance.ts:156-190` | source-verified |
| Effective | compost application | does **not** create a `manureApplicationRecord` | `manure-storage.ts:976-1111` | source-verified |

## Trace

- A filing records `manureApplicationRecordIds` from the compliance records
  covered by its crop years (`registry/compliance.ts:156-190`).
- Compost application bypasses the application-record list entirely, so
  composted manure is not counted in the MMP's attached evidence even though it
  is manure returned to land. This is a scope observation, not a separate
  finding (it does not corrupt state).
- The storage/compost mechanics themselves are covered by the stockpile and
  compost-windrow audits.
