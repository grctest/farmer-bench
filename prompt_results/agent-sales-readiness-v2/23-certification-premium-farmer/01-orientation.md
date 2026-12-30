# 01 — Orientation

**Question:** does `buildObservation` show certification status, transition stage and available premium channels before sale?

## What the design intends

- `lat.md/compliance-trade.md` (`#Certifications`, `#Perception schemas and observation`) says
  `certificationStatus` reports standing, `activeCertifications` is the coverage authority, and
  observation is the agent's read surface before it commits to a sale.
- `lat.md/marketing-channels.md` says direct/food-hub channels may carry
  `requires_certification` and that the outlet gate is the channel authority.
- `lat.md/community-welfare.md` adds that standing/counterparty effects are persisted and
  validated, never caller-supplied.

## What the code actually exposes

`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) attaches a `sales`
projection built by `buildSalesObservationSlices`
(`src/farmbench/engine/observe-views.ts:1574`). That projection is then pruned by
`boundSalesSlices` (`src/farmbench/engine/observe-views-slices.ts:164`) under a hard
`SALES_SLICE_CHAR_BUDGET = 900` (`:116`). `credentials` — the only slice that carries
`certifications` and `availablePrograms` — is **the last entry** in
`SALES_SLICE_PRUNE_ORDER` (`:119–137`), i.e. the first slice deleted when the budget is tight.

The separate `catalogues.channels` projection (`src/farmbench/engine/observe.ts:6411–6417`)
publishes only `id`, `name`, `channelType` and `cropIds`. It never publishes
`requires_certification`, so "available premium channels" cannot be read from observation even if
`credentials` survived.

## Seed-1 probe (runtime-probed)

`probes/probe-certification-premium-season.ts`, arm `CERT_PAID_HERD`:

- `apply_certification` succeeded (`CERT-0-90-1`), then `get_observation` returned
  `sales` keys `["saleableLots", "gradeDiscountLadder", "assetSales", "elevator"]` —
  **`credentialsPresent: false`** (`certificationsInObservation: null`,
  `availableProgramsInObservation: null`).
- `catalogues.channels` sample rows have only `id/name/channelType/cropIds`;
  `channelCataloguePublishesRequiresCertification: false`.
- The image is the same in every arm (BASE, suspended, certified, applying).

What *is* available (so the mechanic is not unworkable, just hidden from observation):

- `get_certifications` (`src/farmbench/tools/registry/certification.ts#certificationToolEntries`,
  order 77) returns per-application `status`, `daysRemaining`, `premiumPct`, `recordCount`,
  `expectedRecords`, `recordsComplete`, `lastAuditYearIndex`, `lastAuditPassed`,
  `auditSchedule`, plus every catalog `availablePrograms` row with `reachableThisRun`.
- `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:282`) returns each channel's
  `requires_certification` and `gateSatisfied` (probe: `food_hub` → `local_csa`,
  `gateSatisfied: false` in BASE, `true` in `LOCAL_CSA_PAID`).

## Finding (HIGH)

**F2** — `buildObservation` silently drops the certification/credentials slice and omits
`requires_certification` from the channel catalogue. An agent that orients only from
`get_observation` (the documented no-hidden-state read) sees neither its own certification
standing nor which channel carries a certification gate. The fix is in
`findings-and-fixes.md` F2 (`SALES_SLICE_FLOOR` / pinned cost, and publish
`requiresCertification` on the channel rows).

## Evidence class

- `runtime-probed` (seed 1): observation payload in every arm.
- `source-verified`: `SALES_SLICE_CHAR_BUDGET` / `SALES_SLICE_PRUNE_ORDER`
  (`observe-views-slices.ts:116,119–137`), `slices.credentials` (`observe-views.ts:2529`),
  `catalogues.channels` (`observe.ts:6411`).
