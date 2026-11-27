# Stage 9 — Pollination contracts and crop sensitivity

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective partial — HB-07/HB-13/HB-09, Observable ✓, Settled partial — HB-13, Repeatable ✓). Findings: HB-07 (sensitivity drift), HB-13 (unconditional fee dock), HB-09 (regrowth starvation partial).

## Public tool/action and exact schema

`manage_bees` action `offers` (optional `fieldId`/`cropId`), `accept_contract` (`offerId`, `hiveCount`, `fieldId`, `cropId`), `inspect_contracts`; generated closed schema includes `offerId`, `hiveCount`, `fieldId`, `cropId`, `contractId` (`COMMON_TOOL_ARG_KEYS:451-463,494`). No separate pollination tool registration exists — all four actions route through `invokeApiaryTool` (`tools/livestock/apiary.ts:13-37` → `registry-apiary-contracts.ts#manageApiaryContracts:185-326`).

## Registration and availability predicate

Single `manage_bees` entry, no `available` predicate. `manageApiaryContracts` returns empty offers when no live colonies exist (`registry-apiary-contracts.ts:138-144`) and requires the apiary catalog at `:199-204`; `accept_contract` validates hive count, offer freshness, colony reservation and that rented colonies are briefed onto a seam (`registry-apiary-contracts.ts:228-326`).

## Handler

`pollinationOffers` (`:43-181`) derives bloom windows from each field's crop stand and GDD stage (`:55-114`), uses the calibrated 7,750¢ fee with a seeded bid factor (`:145-152`), and falls back to the catalog nectar-season window. `accept_contract` (`:228-325`) writes `ApiaryPollinationContract` with `status:'accepted'`, `feeCentsPerHive`, `colonyIds` and a field seam for each rented colony.

## Engine mutation

- `pollinationSensitivity` / `requiredHivesPerAcre` (`bees.ts:457-483`) drive `pollinationFactor` (`:498-523`), which is consumed by `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-31`) → `agronomy.ts:661,726,1330` field quality → `phenology.ts:541-562` → crop yield; `crop-completion.ts:1131,1514-1545` applies the same factor at harvest completion.
- **HB-07:** published sensitivities are pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25; the live `CROP_POLLINATION` table (`bees.ts:457-473`) uses 0.7 for canola/sunflower/potato/alfalfa. The 0.7 also gates contract eligibility (`bees.ts:1327`, `registry-apiary-contracts.ts:61`).
- Contract settlement at day end (`bees.ts:1312-1441`): a delivered colony must have a seam, a flowering sensitive stand, bloom overlap > 0 and positive population/health (`:1322-1346`). Settlement fee = `feeCentsPerHive × fulfilledColonies × feeFactor`, or a 25% booking fee when nothing is delivered (`:1370-1380`).
- **HB-13:** `feeFactor = (1 - fallout.feeDockShare) × forageScale` and `beekeeperFallout({hivesAdjacent:true, bloomSpray:true, coordinated})` is called unconditionally at `:1351-1369` with `bloomSpray: true`. `pollinatorNoticeActive` defaults to false (`engine/sprayer-hygiene.ts:533-549`), so a delivered contract with no `notify_pollinators` record is docked 25% **even when no spray occurred**. `beekeeperFallout` itself is correct (`apiary-quality.ts:859-876`).
- Spraying the colony's own bloom does cause real harm: drift death via `spray_drift_health_loss_points: 5` (`bees.ts:900-930`), beekeeper standing loss (`:1442-1490`) and a 25% fee dock (`:1354-1369`).
- Strip mowing within 45 days reduces nectar 30% (`apiary-quality.ts:700-720`) but does not immediately kill a colony (HB-09).

## Scheduler / Night caller

`createApiarySystem` accumulates `bloomOverlapDays` in the daily tick (`bees.ts:1207-1227`) and settles all accepted contracts when `day === endDay` at Night (`:1312-1414`), posting `cash` debit / `livestock_sales` credit once per contract (`:1423-1441`). The scheduler plays no role in pollination contracts.

## Persisted state and invariants

Contracts persist in `state.apiaryContracts`; `assertApiaryContracts` (`invariants-livestock.ts:415-516`) enforces dates, unique contract IDs, colony references, accepted-vs-settled shape and exact recomputation of `settlementCents` from `settlementKind`/`feeFactor`, including the `POLLINATION_BOOKING_FEE_SHARE = 0.25` booking case (`apiary-booking-fee.ts:1`).

## Observation / alert

`manage_bees action=offers` is the discovery surface; settlement records `deliveryBasis`, `calibratedFeeBandCentsPerHive`, `beekeeperFeeDockShare` and `settlementKind` on the settled contract (`bees.ts:1387-1413`); `apiaryAlerts` warns when outside bloom (`bees.ts:620-627`).

## Ledger / NAV settlement

Pollination revenue posts as `cash` debit / `livestock_sales` credit (`bees.ts:1423-1441`) and refreshes `finance.cashCents` (`:1511-1517`); no receivable is left for a dead colony because delivered-colony checks require live state (`:1340-1345`) and no-delivery contracts settle only the bounded 25% booking fee.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Contract actions in closed `manage_bees` schema | source-verified |
| Reachable | Pass | Bloom windows and live-colony prerequisites are state-derived | source-verified |
| Executed | Pass | Tick settles contracts at window end and posts cash | source-verified |
| Effective | Partial | Yield effect live; sensitivity drift (HB-07), fee dock (HB-13), regrowth haircut (HB-09) | source-verified |
| Observable + recoverable | Pass | Offers, delivery basis, settlement kind and fee band reported | source-verified |
| Settled + durable | Partial | Balanced settlement + invariant recompute, but dock basis is wrong | source-verified |
| Repeatable + economical | Pass | Booking vs delivery settlement is durable and dedup-safe | source-verified |

## Findings

HB-07 (Medium), HB-13 (High), HB-09 (Medium). See `findings-and-fixes.md`.
