# Stage 1 — Orientation

**Question:** does `buildObservation` show stored days, current grade and expected
degradation before the agent decides?

## What the source shows

- `src/farmbench/engine/observe-views.ts` publishes per-lot quality factors, grade and `priceSourceId`; the sales slice includes `cropQualityOutlook`.
- `get_storage_status` (`src/farmbench/tools/registry/observability.ts`) publishes moisture, bin temperature, wet-holding hours/limit, mycotoxin risk, silo heating risk, `nextDaySpoilagePct` and `storageSensitive` per lot.
- `get_inventory` returns lot grade, quantity, moisture and `storedDay`.
- `get_quality_schedule` (`tools/registry/quotes.ts`) gives the grade haircut table.
- Storage aging is also surfaced by `manage_storage action=bin_prep_status` (pest exposure) and storage alerts.

## Verdict

**Works.** The agent can see the current grade, storage age and likely decay
before deciding. No gap.

## Evidence

Source-verified: `engine/observe-views.ts`, `tools/registry/observability.ts`,
`tools/registry/quotes.ts#quotesToolEntries`.
