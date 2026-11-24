# Findings and fixes — pasture and grazing-lease farmer (v4)

Severity-ranked, re-derived against current source. This is a new prompt (81) with no v1/v2 folder; cross-persona v3 items (IG-1, IG-8, pure-tenant F2) were independently re-verified. "Probe" rows come from a light seed-1 dispatcher call; the rest are **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| PG-1 | High | NEW | FIXED (residual) | Lease materializes a grazing field/parcel; AUM basis recorded. |
| PG-4 | High | still-open | FIXED | Grazed forage value credited in `intercropping.ts`. |
| PG-11 | Low | FIXED-in-code | FIXED | Schema keys confirmed present. |
| PG-6 | Medium | NEW | PARTIAL | `reserveQualityReport` now has callers; two helpers still dead. |
| PG-2 | High | NEW | still-open | No paddock creation/seeding. |
| PG-3 | High | NEW | still-open | Paddock intake not credited to herd. |
| PG-5 | High | NEW | still-open | No grazing observation view. |
| PG-7 | Medium | still-open | still-open | Standing grass can't sustain a herd. |
| PG-8 | Medium | NEW | still-open | Stocking unobservable/lease-disconnected. |
| PG-9 | Medium | still-open | still-open | Grazing manure pure/unposted. |
| PG-10 | High | still-open | PARTIAL | Floor enforced, 2/3 profitable; seed 1 negative. |
| PG-12 | Low | NEW | still-open | Failed-fence gating not agent-stageable. |

## PG-1 — High — FIXED (residual)

**Evidence (probe).** `lease_pasture` now accepts `fieldId`/`leaseId`, records `basis`, `animalUnitMonths`, `rateCentsPerAum` and `pastureFieldId`, and materializes a pasture field (`pastureAcres`, `forageKgHa:1500`) plus a leased parcel (`src/farmbench/tools/registry/leases.ts:564-655`). Probe: per-AUM lease → `OK`, `PASTURE-2`, `pastureFieldId:'F-002'`, two installments. `grazingLeaseCents` (`src/farmbench/engine/parcel-transfers.ts:170`) prices both bases; `payableLeaseInstallmentCents` (`lease-engine.ts:250-270`) settles grazing rent. Residual: blank `parcelId` on an unbound AUM lease (see flex-crop-share F7 residual; same code).

**Residual fix.** Normalize empty `parcelId` to `GRAZING-${leaseId}`.

## PG-4 — High — FIXED

**Evidence.** `grazeCoverCrop` now credits both `feedReserveKg` and `feedReserveValueCents` (`src/farmbench/engine/intercropping.ts:322-333`), the latter as `addedFeedKg * NOMINAL_FEED_VALUE_CENTS_PER_KG`. `feedQualityFromValue` (`src/farmbench/engine/livestock-reserves.ts:55-69`) therefore stays at quality 1.0 instead of derating to 0.5. Source-verified, runtime not re-probed.

**Fix.** None.

## PG-11 — Low — FIXED

**Evidence.** The minified fallback schema `lease_pasture` key set includes `acres`, `animalUnitMonths`/`animal_unit_months`, `rateCentsPerAcre`/`rate_cents_per_acre`, `rateCentsPerAum`/`rate_cents_per_aum`, `fieldId`/`field_id` and `leaseId`. Probe dispatched both bases.

**Fix.** None.

## PG-6 — Medium — PARTIAL

**Evidence.** `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:254`) now has callers in `src/farmbench/tools/livestock/registry-livestock-depth.ts` and `src/farmbench/tools/registry/foundation.ts`. `grazingDaysAvailable` (`src/farmbench/engine/housing-grazing.ts:75`) and `reserveCoverageDays` (`livestock-reserves.ts:240`) still have no callers, and the stale "believed-unused dead code" header at `housing-grazing.ts:2-7` remains.

**Fix.** Wire the two remaining helpers into `manage_pasture status`/`get_herd_status`/observation and delete the stale note.

## PG-2 — High — still-open

**Evidence.** No `create_paddock`/`establish_paddock` tool exists; `state.paddocks` is not seeded in `src/farmbench/engine/scenario.ts` (grep found no `paddocks` there). Rotation tools are registered (`src/farmbench/tools/registry/housing.ts:696-740`) but operate on an existing array, so `check_rotation`/`graze_paddock`/`rotate_pasture` still resolve to `UNKNOWN_ID`. Source-verified, runtime not re-probed.

**Fix.** Add an `establish_paddock` tool validating with `src/farmbench/engine/housing.ts#validatePaddockState`, create paddocks from `lease_pasture`/`manage_pasture assign`, or seed two paddocks in a grazing opening.

## PG-3 — High — still-open

**Evidence.** `invokeRotatePasture`/`invokeGrazePaddock` (`src/farmbench/tools/registry/housing.ts:366,514`) return `intakeKg`/`demandKg` but contain no `feedReserveKg`/`feedReserveValueCents` write (grep of that file found none). The engine `grazePaddock` (`src/farmbench/engine/grazing.ts:209-260`) computes intake correctly; the adapter drops it.

**Fix.** Credit intake to each grazing herd at nominal value (`NOMINAL_FEED_VALUE_CENTS_PER_KG`, `livestock-reserves.ts:52`) or offset next-tick need as `livestock-tick.ts:536-566` does.

## PG-5 — High — still-open

**Evidence.** `src/farmbench/engine/observe-views.ts` has no pasture/paddock/rest/density/grazing-days fields; the only grazing import is `droughtForageFactor` (`observe-views.ts:74`). `manage_pasture action=status` exists (`src/farmbench/tools/registry/field-work.ts:1019+`) but is not advertised as a profit lever. Source-verified, runtime not re-probed.

**Fix.** Add a `grazing` observation view (pasture acres/forage, rest clocks, density, grazing days, cover days) and a `visibleProfitOpportunities` lever with `tool:'manage_pasture'`.

## PG-7 — Medium — still-open

**Evidence.** `src/farmbench/engine/livestock.ts#mortalityCheck:149` still scores `feedReserveKg === 0` as total shortage (`:149-157`), and nightly regrowth (`:340-380`) still outpaces the tick's per-phase offtake (`livestock-tick.ts:539-566`). Standing grass is not passed into feed sufficiency. Source-verified, runtime not re-probed.

**Fix.** Pass `pastureFeedKgPerHead` into feed sufficiency (or store it in reserve) and calibrate regrowth/offtake; add a 30-day non-collapse regression.

## PG-8 — Medium — still-open

**Evidence.** Stocking is live at `src/farmbench/engine/livestock-tick.ts:796-812` (calls `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`), but `SUSTAINABLE_AU_PER_HA` is still a private constant (`:106`), no density/penalty appears in observation or `get_herd_guide`, and `lease_pasture`'s field is now created so the lease/acres link exists (PG-1) but density is not surfaced. The stale `housing-grazing.ts:2-7` note persists.

**Fix.** Export the threshold, publish density/penalty/grazing-days/cover-days in observation and `get_herd_guide`, and delete the stale note.

## PG-9 — Medium — still-open

**Evidence.** `src/farmbench/engine/grazing.ts:675` still labels `manureHandlingEconomics` "Pure and unposted"; `penManureZoneSpread` (`:552`) has no tick caller outside tests; `livestock-tick.ts` still notes manure handling labor is `not_modeled`. Source-verified, runtime not re-probed.

**Fix.** Post handling cost/labour to the ledger and route captured N through `applyFinishedCompost` when grazed manure is spread; wire into a paid `manage_manure` action.

## PG-10 — High — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 −478,835c, seeds 2/3 +945,707c/+1,469,650c with an enforced 1-cent floor (`scripts/check-reference-year.ts`). Fixed-cost/yield calibration for seed 1 still needs external data (`lat.md/validity-evidence.md:11`). The v3 "0/3 profitable, no floor" claim is obsolete.

**Fix.** Resolve external calibration before adding a grass-rent profitability band; do not force a sign with arbitrary constants.

## PG-12 — Low — still-open

**Evidence.** Failed-fence gating is real (`src/farmbench/tools/registry/field-work.ts:1090` returns `PASTURE_ASSET_FAILED`), but no dated observation alert names `repair_infrastructure_asset`; grep of `observe-views.ts` found no such enabling tool. Source-verified, runtime not re-probed.

**Fix.** Add a dated observation alert with `enablingTool:'repair_infrastructure_asset'`.

## v3 findings closed by applied fixes

PG-1 and PG-4 are verified closed (PG-1 with a cosmetic `parcelId` residual); PG-11 was already expressible. PG-6 is partially closed. PG-2, PG-3, PG-5, PG-7, PG-8, PG-9 and PG-12 remain open; PG-10 is partially closed by the enforced floor. No NEW or REGRESSED defects in v4.
