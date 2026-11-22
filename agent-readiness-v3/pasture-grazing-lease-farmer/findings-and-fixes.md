# Findings and fixes — pasture and grazing-lease farmer (v3)

Severity-ranked, code-derived findings for scenario 81. This is a new prompt with no v1/v2 folder of its own; "cross-persona" rows carry the current status of the same defect in the related v3 audits (`pure-tenant-farmer`, `intercrop-grazing-farmer`, `conservation-lease-farmer`). Every status was re-derived from current source and seed-1 probes (PG-P1..P4 in [README.md](README.md)).

## Critical / High

### PG-1 — High — NEW — AUM/acre lease charges rent but creates no grazing asset
- **Evidence:** PG-P2: `lease_pasture {animalUnitMonths:100, rateCentsPerAum:5000}` → `OK`, `PASTURE-2`, 500,000¢, `[250000,250000]`, `structure:'grazing'`; parcels/fields/paddocks stayed at 1/1/0. Same for the per-acre call (120,000¢). Rent still settles: `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents:216-226` returns the installment for `structure:'grazing'`, and `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight:278-328` posts it on days 1/215.
- **Cause:** `src/farmbench/tools/registry/leases.ts:428-481` calls `createLeaseAgreement` with no `parcelId`; `src/farmbench/engine/lease-engine.ts#createLeaseAgreement:50-82` only stores `parcelId` when supplied. `acres` defaults to 1 for an AUM lease (`leases.ts:464-465`), so even the acreage field misrepresents the contract.
- **Fix:** extend `createLeaseAgreement` with `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`/`paddockIds`; have `lease_pasture` accept `fieldId`/`parcelId`, materialise or bind a grazing field with `pastureAcres`, and stamp `field.grazingLeaseId`. Stop defaulting `acres:1` for AUM. Regression: after `lease_pasture`, `state.fields` gain a pasture field and rent still posts exactly two installments.

### PG-2 — High — NEW — Paddock/rotation tool group is unreachable
- **Evidence:** PG-P3: `check_rotation`, `graze_paddock`, `rotate_pasture`, `fence_check` all → `UNKNOWN_ID`. `state.paddocks` is an optional seam (`src/farmbench/engine/state/types.ts:413`) and no opening or tool creates it; paddock writes in `src/farmbench/tools/registry/housing.ts` only mutate an existing array.
- **Fix:** add `create_paddock`/`establish_paddock` (validate with `src/farmbench/engine/housing.ts#validatePaddockState:263`) or create paddocks from `lease_pasture`/`manage_pasture assign`; seed two paddocks in the grazing opening. Regression: a stock seed-1 run can call `check_rotation` → `OK` on day 1.

### PG-3 — High — NEW — Paddock grazing does not feed the herd
- **Evidence:** `src/farmbench/tools/registry/housing.ts:397-439` (`invokeRotatePasture`) and `:494-521` (`invokeGrazePaddock`) return `intakeKg`/`demandKg` but write only `state.paddocks`. No `herd.feedReserveKg`/`feedReserveValueCents` update. `src/farmbench/engine/grazing.ts#grazePaddock:209-260` computes `intakeKg` correctly; the adapter drops it.
- **Fix:** credit intake to each grazing herd at nominal value (`NOMINAL_FEED_VALUE_CENTS_PER_KG`, `src/farmbench/engine/livestock-reserves.ts:52`) or offset next-tick need as `src/farmbench/engine/livestock-tick.ts:536-566` does. Regression: grazed herd condition > ungrazed control after 30 days.

### PG-4 — High — still-open (cross-persona intercrop-grazing IG-1) — Grazed forage is half-valued
- **Evidence:** `src/farmbench/engine/intercropping.ts:217-220` adds `feedReserveKg` but not `feedReserveValueCents`; `src/farmbench/engine/livestock-reserves.ts#feedQualityFromValue:55-69` then derates to 0.5. The livestock tick reads that quality at `src/farmbench/engine/livestock-tick.ts:649-656`.
- **Fix:** add `feedReserveValueCents` proportional to `consumedKgHa × areaHa × NOMINAL_FEED_VALUE_CENTS_PER_KG` in `grazeCoverCrop`. Regression: feed quality stays 1.0 after a cover-graze bout.

### PG-5 — High — NEW — Orientation has no grass budget
- **Evidence:** `src/farmbench/engine/observe.ts#buildObservation` has no pasture/paddock/rest/density fields; grep finds only lease deadline code at `:1705-1733`. PG-P1/P4 observations had no grazing lever (opportunity slice = `poultry`, `crop`, `livestock_processing`, `herd`/`wool`). `manage_pasture action=status` exists (`src/farmbench/tools/registry/field-work.ts:1019-1034`) but is not advertised; `src/farmbench/engine/profit-opportunities.ts:17-194` and `src/farmbench/providers/prompt.ts` omit it.
- **Fix:** add a `grazing` observation view (pasture acres/forage, rest clocks, density, grazing days, cover days) and a `visibleProfitOpportunities` lever with `tool:'manage_pasture'`, plus a cheat-sheet line.

### PG-10 — High — still-open (external data) — No profitable fixed-seed year
- **Evidence:** `docs/reference/scripted-year-baseline.json`: seed 1 `-5,634,594¢`, seeds 2/3 also negative (0/3 profitable). `lat.md/agent-readiness.md:27,35` records the open fixed-cost/yield calibration item; `lat.md/validity-evidence.md#Baselines` notes no enforced floor.
- **Fix:** resolve external calibration first; then add a grass-rent driver band and a profitability assertion. Do not force a sign with arbitrary constants.

## Medium

### PG-6 — Medium — NEW — `grazingDaysAvailable` and `reserveQualityReport` are dead code
- **Evidence:** no callers in `src`/`tests` for `src/farmbench/engine/housing-grazing.ts#grazingDaysAvailable:75` or `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport:254`. `reserveCoverageDays:240` likewise has no tool caller.
- **Fix:** wire all three into `manage_pasture status`, `get_herd_status` and `buildObservation` so grazing-days bounds, cover days and feed quality reach the agent before collapse.

### PG-7 — Medium — still-open (cross-persona) — Standing grass does not sustain a herd
- **Evidence:** PG-P4: 40 sheep on 40 ac at 1,500 kg/ha, no bought feed → head 40→4, health 100→0, condition 1 in six days; forage rose 1,500→1,521 kg/ha. `src/farmbench/engine/livestock.ts#mortalityCheck:138-148` scores `feedReserveKg === 0` as total shortage; nightly regrowth (`livestock.ts:340-380`) exceeds the tick's per-phase offtake (`livestock-tick.ts:539-566`).
- **Fix:** pass `pastureFeedKgPerHead` into feed sufficiency (or store it in reserve), and calibrate regrowth/offtake; add a 30-day non-collapse regression at recommended AU/ha.

### PG-8 — Medium — NEW — Stocking is wired but unobservable and lease-disconnected
- **Evidence:** `src/farmbench/engine/livestock-tick.ts:95-102` (private `SUSTAINABLE_AU_PER_HA`), `:575-594` (density/penalty/mortality), `:775` (mortality), `:869-876` (health). `src/farmbench/engine/housing-grazing.ts:2-7` still calls these functions "believed-unused dead code" — stale. `lease_pasture` creates no `pastureAcres`, so density ignores rented pasture.
- **Fix:** export the threshold, add density/penalty to observations and `get_herd_guide`, bind lease acres to field pasture, call the stocking helpers on the paddock path too, and delete the stale note.

### PG-9 — Medium — still-open (cross-persona intercrop-grazing IG-8) — Grazing manure is pure/unposted
- **Evidence:** `src/farmbench/engine/grazing.ts#manureHandlingEconomics:648-725` and `#penManureZoneSpread:526-607` are explicitly "Pure and unposted" (`:641-647`); the tick note says "manure handling labor cost is explicitly not_modeled" (`src/farmbench/engine/livestock-tick.ts:834`). No callers outside tests.
- **Fix:** post handling cost/labour to the ledger and route captured N through `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` when a grazed herd's manure is spread; wire `manureHandlingEconomics` into a paid `manage_manure` action.

### PG-12 — Low — NEW — Failed-fence gating is real but not agent-stageable
- **Evidence:** `src/farmbench/tools/registry/field-work.ts:1057-1064` returns `PASTURE_ASSET_FAILED`; failures come from seeded `advanceInfrastructureNight`, and `src/farmbench/tools/registry/infrastructure.ts:21-151` exposes inspect/repair/status but no report action.
- **Fix:** add a dated observation alert with `enablingTool:'repair_infrastructure_asset'` (and an optional report action if breach decisions are in scope).

## Low

### PG-11 — Low — NEW (FIXED-in-code / doc drift) — AUM/acre arguments are expressible
- **Verified:** `src/farmbench/tools/registry.ts:275-282` declares required alternatives; `src/farmbench/tools/input-schema-fallbacks.json` lists every grazing-lease argument; PG-P2 dispatched both bases. No schema fix needed for pasture. Only the sibling flex-trigger args remain schema-rejected (inherited `pure-tenant` NEW-2), which does not block this persona.
- **Fix:** none for pasture; optionally align flex-trigger fallbacks in the shared lease schema.

## Status of v1/v2 findings for this scenario

There is no `agent-readiness/pasture-grazing-lease-farmer/` or `agent-readiness-v2/pasture-grazing-lease-farmer/` folder, so no v1/v2 finding IDs are carried forward. Cross-persona findings inherited from related **v3** audits are marked with their source ID above (IG-1, IG-8) and were independently re-verified here. The related `pure-tenant-farmer` audit's F2 ("AUM `lease_pasture` charges real rent and does not crash; still creates no grazing field/asset") is reproduced exactly as PG-1 and remains PARTIAL/still-open in current code.

## Regression-test checklist (to accompany any fix)

1. `lease_pasture` per-acre **and** per-AUM each create a lease with a grazing asset and two dated installments.
2. `check_rotation` / `graze_paddock` / `rotate_pasture` reachable on a fresh seed-1 run with seeded paddocks.
3. Grazed intake increases `feedReserveKg` and `feedReserveValueCents`; feed quality stays 1.0.
4. Stocking density, sustainable AU/ha, grazing days and cover days appear in `get_observation`.
5. A grass-only herd at recommended stocking holds condition for 30 days without bought feed.
6. Seed-1 leased-grass year is no worse than the no-lease control after the external calibration floor is set.
