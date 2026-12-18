# Stage 4 — Placement and relocation

Question: can the agent move hives to a safer site, and at what cost?

## What works

- **source-verified** `manage_bees action=establish` buys a colony for `hive_value_cents`
  (25,000 cents), up to `max_colonies` 30 (`src/farmbench/tools/livestock/registry-livestock-bees.ts:285-354`,
  `src/farmbench/catalog/data/apiary/apiary.json:8-10`), starting at yard with
  `placementConfigured: false`.
- **source-verified** `manage_bees action=place` (`registry-livestock-bees-actions.ts:91-293`)
  writes `placement`, `placementFactor`, `placementConfigured` and `geographyBasis`
  (`:206-217`), charges a move fee only when a `plan_move` plan carries a distance
  (`:147-169`), and applies `hiveMoveStress` (`:142-146`).
- **source-verified** `manage_bees action=reposition` (`:1220-1388`) writes
  `siteKind: site` into the seam (`targetSeam`, `:1258-1263`), so moving to `yard` clears a
  stock/water hazard. This confirms the prompt's "hazard clearing on reposition" claim.
- **source-verified** `repositionCost` (`apiary-quality.ts:686-704`) is
  `max(0.5, 0.15 + 0.2 × km)` hours; `hiveMoveStress` returns 3 health loss with no plan and
  1 for a planned night move worked in daylight (`bees.ts:563-586`). `plan_move` is reachable
  through `manage_bees` (`registry-livestock-bees.ts:206-207`).

## What is broken or missing

- **source-verified (carried F1)** `manage_bees place` never derives `siteKind` from `site`.
  The seam is upserted only from `briefing.seam`/`seamFromPlan` (`:218-225`); with neither,
  no seam is written at all. After `place site=spray_adjacent`, `createApiarySystem` sees no
  `siteKind` and skips `assessHiveSiting` (`bees.ts:1181-1190`). If an older seam exists, its
  `siteKind` stays stale. The handler's own `data` does not echo the persisted `siteKind`
  (unlike `reposition`, `:1371-1375`).
- **source-verified** `reposition` can never target `stock_route` or `water_point`: `site` is
  validated by `isApiaryPlacement` (`:1236-1242`) and then overwrites any briefing
  `siteKind` (`:1258-1263`). Once a colony is placed, the stock and water hazards are
  unreachable forever; only `yard`, `near_bloom` and `spray_adjacent` can be selected.
- **source-verified** there are two parallel site labels: `placement` (3 values, drives
  drift standoff and placement factor) and seam `siteKind` (5 values, drives siting hazard).
  `place` can set them to different values in one call (`site: 'yard'`, `siteKind: 'stock_route'`).
- **source-verified** move pricing takes a caller labour rate
  (`labourRateCentsPerHour`, `:153-157`, `:1301-1305`, default 1,800). The provider schema does
  not expose that key, so an agent cannot set it, but direct/CLI callers can drive the fee to
  one cent; a rate of 0 makes `postLedgerEntry` throw on a zero-amount entry
  (`src/farmbench/engine/ledger.ts:664-682`). The apiary's other labour path
  (`apiaryExtractionLabour`) is state-derived by contrast (`apiary-quality.ts:250-282`).

## Fix

- `registry-livestock-bees-actions.ts#manageBeesPlace`: include `siteKind: site` in the seam
  upsert (create the seam when absent), exactly as `reposition` does; echo it in `data`.
- Extend `ApiaryPlacement`/`isApiaryPlacement` to all of `HIVE_SITE_KINDS`, or delete the
  duplicate enum and validate `site` against `HIVE_SITE_KINDS` in both handlers. In
  `reposition`, let an explicit briefing `siteKind` win over `site`.
- Derive the move labour rate from state (owner/worker rate) instead of the input, and refuse
  a non-positive computed fee before posting.
