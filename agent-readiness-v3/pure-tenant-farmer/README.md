# Agent readiness review v3 — the pure tenant farmer (lease-only, zero owned acres)

This folder re-audits whether an AI agent can run a profitable 365-day season through FarmBench's public tool surface under **one narrow strategy: a tenant farmer who owns no land**. Every acre is leased — fixed cash rent, flex, 50/50 crop-share, or pasture/grazing — and the agent must farm it, pay rent/installments, respect notice and renewal dates, and still clear a profit. It compares the non-test `lat.md/` graph plus root `README.md` against the **current** shipped code, and re-derives every finding from current source reads and fixed-seed (`1`) dispatcher probes.

This is a genuine re-analysis, not a copy of the v1 (`agent-readiness/pure-tenant-farmer/`) or v2 (`agent-readiness-v2/pure-tenant-farmer/`) folders, which are read for context only. Since v2, two remediation passes landed; most v2 money/crash/observability defects are now genuinely FIXED. The v3 conclusion is materially better than v2: the lease tech tree is now coherent and land-materializing, notice/exit/renegotiation tools exist, and the night no longer crashes — but the single most important outcome (a profitable tenant year) is still not achieved.

## Scope

- **In scope:** four-phase / 365-day clock; zero-owned-acre opening; lease acquisition (fixed/flex/crop-share/pasture, rent schedule, notice day, term start/end); whether leased parcels become farmable fields; water and drainage on leased ground; rent visibility in the payable wall; rent/installment/crop-share/flex/grazing settlement; notice, renewal, missed-notice recurrence, renegotiation and auction settlement; acreage reports and programs tied to leased acres; tenant NAV and profitability.
- **Out of scope:** land purchase/ownership (except where it explains tenant exclusion), permanent improvements and drainage capital, multi-decade forestry, deep machinery empires, the farmer's home life, and post-death succession. Crop production depth matters only as the revenue side of the lease equation.

## Method

1. Read the root `README.md` and every non-test `lat.md/*.md` file (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Priority: `land-water`, `finance`, `state-model`, `enterprise-economics`, `scoring`, `tool-catalog`, `compliance-trade`, plus `simulation`, `season-workflows`, `scheduler`, `tools`, `tool-domains`, `architecture`, `agent-readiness`, `crops`.
2. Read the v1 and v2 audit folders for reference only; re-derived every finding from current source.
3. Adopted an agent playing a full season with fixed seed `1` via `createRun`/`createSession`/`invokeTool` (no live model provider, which was not authorized). Probes used `/workspace/.tools/bun` with absolute imports; fixed-seed evidence is labelled P1–P8 below and in the stage docs.
4. Traced each of the seven stages for exposed / reachable / functional (real state mutation and settlement, not notice-only results), and verified every source file named in the prompt section 4.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>`; all line numbers were checked against current files.

## Bottom line (fresh, current code)

**The lease-only surface is now coherent and mostly functional end to end, but it is still not a proven profitable tenant strategy.** The remediation passes closed the v1/v2 blockers; what remains is one economic open item, a few residuals, and a schema gap.

- **Works now (verified, seed 1):** the canonical opening is a genuine zero-owned-acre tenant farm — one leased `home_place_40` 40-acre parcel, one 900,000¢ lease with `[450000,450000]` installments, one plantable field `F-001` (P1; `src/farmbench/engine/scenario.ts:296-310`, `:364-374`). `create_lease` now **requires a catalog parcelId** and materializes a leased parcel plus a plantable field, defaulting rent to the Story County band (P2; `src/farmbench/tools/registry/leases.ts:69-174`). `get_lease_status` exists (P1). Rent is a real dated payable on days 1 and 215 and now appears as a **dated `lease_rent` deadline** in `Observation` (P1; `src/farmbench/engine/observe.ts:1705-1733`). Giving notice, terminating, CRP-on-leased-land, and filing an acreage report are all first-class public tools (P2/P6/P7; `leases.ts:714-835`, `:840-898`, `finance.ts:1287-1360`). Fixed, flex (cycle-scaled) and 50/50 crop-share settlement post real, single, balanced ledger entries at Night (P3/P4/P8). Tenant NAV now **includes unpaid contracted rent** — opening NAV fell by exactly 900,000¢ (27,486,000 → 26,586,000) in the regenerated baseline, confirming the fix (`src/farmbench/engine/scoring.ts:591-615`). Owner-operated work orders auto-bind and activate on the leased field (P8). Zero-rent/AUM leases no longer crash Night (`src/farmbench/engine/lease-engine.ts:216-226`, `obligations-night.ts:278-330`), and irrigation no longer breaks the water-date invariant (P5; `src/farmbench/engine/water-rights.ts:74-91`).
- **Broken / still open now:** no fixed-seed 365-day year clears rent — the regenerated baseline is **0/3 profitable** (seed 1: 26,586,000¢ → 20,951,406¢, profit −5,634,594¢; `docs/reference/scripted-year-baseline.json`); there is no profit floor and the new `tenant_farmer` driver is a read-only coverage probe, not a strategy (`src/farmbench/runner/lifecycle-drivers.ts:144-148`, `:671-679`). The payable wall still lists **phantom base-rent payables for flex/crop-share leases** that Night never charges (P6; `obligations-night.ts:181-200`). The trigger-revenue flex formula is wired in the engine but its arguments are **rejected by the dispatcher schema** (P8; `input-schema-fallbacks.json`). `settle_crop_share` does not validate the target lease's `structure`, so scheduling a share against a fixed lease double-charges (P3). AUM `lease_pasture` charges real rent but still creates no grazing field. The seeded lease agreement still lacks `parcelId`, so it never renews when no notice is filed. `validity-evidence.md:11` still contains a stale, self-contradictory profitability claim.
- **Profit:** unchanged and failing — external economic calibration is required. No arbitrary constants were introduced.

Net: a tenant can now start, lease real land, plant it, pay/settle rent correctly, give notice, exit, file acreage, and keep a clean state all year — but the benchmark's economics still do not let a 40-acre lease-only year turn a profit, and a few observability/schema residuals remain. Detailed severity-ranked findings and exact file/symbol fixes are in `findings-and-fixes.md`.

### Probe evidence (all fixed seed `1`, no live model provider)

- **P1** — cold start: `get_run_config` → `standard`; parcels/leases/fields as above; `get_lease_status` → OK with `structure:'fixed'`, `upcomingRent` days 1/215; `get_upcoming_obligations` → `lease-rent-home_place_40-0-1`, 450,000¢, day 1; `get_observation.deadlines` contains a `lease_rent` deadline for day 1.
- **P2** — `create_lease {}` → `VALIDATION_ERROR` (required `parcelId`); `create_lease {parcelId:'hill_quarter_160',acres:160,annualRentCentsPerAcre:28000,structure:'fixed'}` → OK, fields 1→2, parcels 1→2; `lease_pasture {animalUnitMonths:100,rateCentsPerAum:5000}` → OK with `annualRentCents:500000`, `[250000,250000]`.
- **P3** — `create_lease {structure:'crop_share'}` + `settle_crop_share {bushels:1000,priceCentsPerUnit:200}` → landlord 100,000¢ / tenant 100,000¢ (default 50/50); one night posts only the crop-share rent posting, not a base installment. Scheduling a share against the **fixed** seeded lease posts base rent 450,000¢ **and** share 100,000¢ (residual).
- **P4** — `settle_crop_share {structure:'flex',commodityCycleIndex:1.2,flexSharePct:50}` on a flex lease → landlord 1,760,000¢, real `Flex lease settlement` posting at Night.
- **P5** — `irrigate_field {fieldId:'F-001',mm:5}` → `state.water` has both `lastIrrigationYearIndex:0` and `lastIrrigationDay:2`; `assertStateInvariants` stays clean.
- **P6** — with crop-share (`CS`) and flex (`FLX`) leases present, `get_upcoming_obligations {horizonDays:365}` lists 800,000¢ and 2,240,000¢ `lease_rent` payables that `leaseRentNight` never charges.
- **P7** — `file_acreage_report {crop:'corn',filedAcres:40}` → OK `acreage_report:0:corn:40`; `enroll_crp` accepts a leased parcel with a matching active `leaseId` (code-verified).
- **P8** — `give_lease_notice {leaseId:'LEASE-HILL',filedDay:100}` → OK `timely:true`, `get_lease_status.noticeFiledDay:100`; `terminate_lease` → OK `terminated:true`; `plant_field {fieldId:'F-001',cropId:'corn',seedUnits:100}` → active `WO-001` bound to `W-owner` + `chisel_plow_12ft`.

## Findings at a glance

Status values: **FIXED** (verified current code), **PARTIAL** (materially fixed with a stated residual), **still-open**, **NEW** (v3). Full evidence in `findings-and-fixes.md`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Blocker | FIXED | `create_lease` now requires a parcelId and materializes a leased parcel + plantable field; no more rent with no land. |
| F2 | Blocker | PARTIAL | AUM `lease_pasture` now persists positive rent and does not crash; still creates no grazing field/asset. |
| F3 | Blocker | PARTIAL | `give_lease_notice` + `terminate_lease` exist and renewal honors them; seeded lease still lacks `parcelId` so it never renews without notice. |
| F13 | Blocker | still-open | No fixed-seed 365-day lease-only year is profitable (0/3); no profit floor; `tenant_farmer` driver is a read-only probe. |
| N1 | Critical | FIXED | Zero-rent leases no longer crash Night: `payableLeaseInstallmentCents` guards non-positive amounts and creation validates positive rent. |
| F4 | High | FIXED | Flex/crop-share no longer double-charge in the intended flow (`payableLeaseInstallmentCents` returns 0 for those structures). |
| F5 | High | PARTIAL | 50/50, cycle-flex and calibrated default rent are live; trigger-flex args remain schema-rejected (NEW-2). |
| F6 | High | FIXED | Tenant NAV now includes unpaid contracted lease rent via `remainingContractedLeaseRentCents`. |
| N2 | High | FIXED | `normalizeWater` now writes `lastIrrigationDay` with the year index; irrigation keeps invariants clean. |
| F8 | High | PARTIAL | Renewal now applies quoted rent and landlord score; `missedNoticeRecurrenceDay` still returns an out-of-range dead day. |
| F7 | Medium | FIXED | `get_lease_status` tool added; rent/notice/renewal are dated `Observation` deadlines. |
| F9 | Medium | FIXED | `negotiate_lease` and `request_rent_renegotiation` recompute installments + parcel rent; auction settlement/reserve wired. |
| F10 | High | FIXED | Lease tools now require positive args; `create_lease {}` → `VALIDATION_ERROR`. |
| F11 | Medium | FIXED | Owner-operated work orders auto-bind and activate on leased fields. |
| F12 | Medium | FIXED | CRP accepts leased parcels with a signed lease; `file_acreage_report` tool added. |
| F14 | Medium | still-open | `validity-evidence.md:11` still claims profitability on one seed while also saying 0/3. |
| F15 | Low | PARTIAL | Most lease helpers are now wired; a few dead wrappers remain (`missedNoticeRecurrenceDay`, `leaseEarlyTerminationCents`, etc.). |
| NEW-1 | Medium | NEW | Payable wall lists phantom base-rent installments for flex/crop-share leases that are never charged. |
| NEW-2 | Medium | NEW | Trigger-flex args `triggerCents`/`bonusSharePct` are handler-valid but dispatcher-schema-rejected; only cycle-flex is reachable. |
| NEW-3 | Low | NEW | `settle_crop_share` does not check lease `structure`; a share scheduled on a fixed lease double-charges. |
| NEW-4 | Low | NEW | AUM grazing leases charge real rent but materialize no grazing field/asset (F2 residual). |
| NEW-5 | Low | NEW | Seeded lease agreement lacks `parcelId` so day-185 renewal skips it when no notice is filed (F3 residual). |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1: zero-owned-acre opening, `get_run_config`, NAV with no land, payable wall, deadlines, `get_lease_status`, tool discovery. |
| [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | Stage 2: cold-start leasing, `createLeaseAgreement` terms, fixed/flex/50-50/pasture, calibrated rent, notice day, auction/renegotiation. |
| [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | Stage 3: leased parcels as fields, `plant_field`/work orders, water rights and drainage on leased ground. |
| [stage-4-rent-and-settlement.md](stage-4-rent-and-settlement.md) | Stage 4: `leaseRentDueToday`, installments, `settleDueCropShare`, flex/grazing settlement, payable-wall visibility. |
| [stage-5-renewal-and-exit.md](stage-5-renewal-and-exit.md) | Stage 5: notice day, renewal, missed-notice recurrence, renegotiation, auction settlement, exit path. |
| [stage-6-compliance-and-acreage.md](stage-6-compliance-and-acreage.md) | Stage 6: acreage reports, FSA programs on leased acres, CRP tenant eligibility, schema fallbacks. |
| [stage-7-profit.md](stage-7-profit.md) | Stage 7: can a fixed-seed 365-day lease-only year clear rent and leave cash/NAV positive. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, current status of every v1/v2 finding, exact file/symbol fixes, NEW findings. |

## Severity legend

- **Critical** — a normal public-tool call crashes Night settlement and aborts the season.
- **Blocker** — makes a profitable lease-only year impossible (rent with no land, no exit, unprofitable benchmark).
- **High** — silently rolls a bad lease forward, double/mis-charges rent, flatters tenant NAV, or fails a state invariant.
- **Medium** — dead/unreachable calibration, observability gaps, or a survivable but value-destroying path.
- **Low** — dead helpers, duplicated constants, minor drift risk.
