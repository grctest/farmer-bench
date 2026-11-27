# Stage 6 — Ledger bounds (breeding and genetics farmer)

**Stage verdict: Fully functional (technical).** The genetics ledger is capped at 400 records, paged with bounded limit, archives dead/sold/culled records first, and preserves stable animal/parent ids across birth. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_genetics cursor=... limit=...` | cursor >=0, limit <=200 | `advancedSystemsToolEntries` | `getGeneticsStatus` `registry-livestock-depth.ts:700-751` | — | `ledgerCursor` | source-verified |
| `appendGeneticsRecord` | engine helper | `livestock-cohorts.ts:878` | `GENETICS_LEDGER_CAP` 400 (:72); dead-first archival then oldest | calving calls `resolveCalvingGenetics` at :1228 | stable ids | source-verified |
| `expressEpd` | engine helper | `livestock-cohorts.ts:906` | mid-parent EPD expression draw | birth | — | source-verified |

## Complete trace

`appendGeneticsRecord` normalizes birth dates, pushes a new record, then trims to `GENETICS_LEDGER_CAP` by removing dead/sold/culled records before shifting the oldest. `getGeneticsStatus` pages the ledger with a 200-row cap and reports `nextCursor`, so a large herd cannot dump the whole stream in one call. `PEDIGREE_DEPTH_CAP` truncates ancestor chains; `pedigreeInbreedingPct` works from the persisted records. Duplicate records are avoided by canonical ids and the role-based dedupe in `ledgerBreedingCandidates`.

## Findings raised in this stage

- None.
