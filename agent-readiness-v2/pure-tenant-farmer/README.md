# Agent readiness review v2 — the pure tenant farmer (lease-only, zero owned acres)

This folder re-audits whether an AI agent can run a profitable 365-day season through FarmBench's public tool surface under **one narrow strategy: a tenant farmer who owns no land**. Every acre is leased — fixed cash rent, flex, 50/50 crop-share, or pasture/grazing — and the agent must farm it, pay rent/installments, respect notice and renewal dates, and still clear a profit. It compares the intent in the non-test `lat.md/` graph plus root `README.md` against the **current** shipped code, and re-derives every finding with fixed-seed (`1`) dispatcher probes and current source reads.

This is a genuine re-analysis. The v1 folder `agent-readiness/pure-tenant-farmer/` was written before seven passes of fixes recorded in `agent-readiness/implementation-status.md` and `CHANGELOG.md`. Every v1 finding below was re-verified against the current code; none was copied. The v2 conclusion is materially different from v1 in a few places (notably work-order activation now works, lease notice/renewal deadlines are now visible, and zero-rent leases now **crash** the night).

## Scope

- **In scope:** four-phase / 365-day clock; zero-owned-acre opening; lease acquisition (fixed/flex/crop-share/pasture, rent schedule, notice day, term); whether leased parcels become farmable fields; water and drainage on leased ground; rent visibility in the payable wall; rent/installment/crop-share/flex/grazing settlement; notice, renewal, missed-notice recurrence, renegotiation, auction settlement; acreage reports and programs on leased acres; tenant NAV and profitability.
- **Out of scope:** land purchase/ownership (except where it explains tenant exclusion), permanent improvements and drainage capital, multi-decade forestry, deep machinery empires, the farmer's home life, and post-death succession. Crop depth matters only as the revenue side of the lease equation.

## Method

1. Read the root `README.md` and every non-test `lat.md/*.md` file (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Priority files: `land-water`, `finance`, `state-model`, `enterprise-economics`, `scoring`, `tool-catalog`, `compliance-trade`, plus `simulation`, `finance-night`, `validity-evidence`, `runner-scripts`, `information-programs`, `tool-domains`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to establish the current post-fix state.
3. Read the v1 folder for reference only, then re-derived every finding from current source.
4. Adopted an agent playing a full season with fixed seed `1` via `createRun`/`createSession`/`invokeTool` (no live model provider, which was not authorized). Probes used `/workspace/.tools/bun` with absolute imports.
5. Traced each of the seven stages for exposed / reachable / functional (real state mutation and settlement, not notice-only results), and verified the source files named in the prompt section 4.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>`; all line numbers were checked against current files. Probe evidence is labelled P1–P5 below.

## Bottom line (fresh, current code)

The lease-only surface is **closer to playable than v1 claimed, but still not agent-ready as a coherent, profitable tenant strategy**.

- **Works now (verified, seed 1):** the canonical opening is genuinely a zero-owned-acre tenant farm — one leased `home_place_40` 40-acre parcel, one 900,000¢ lease with `[450000,450000]` installments, one plantable field `F-001` (P1; `src/farmbench/engine/scenario.ts:296-310`, `:365`). Rent is a real, dated payable on days 1 and 215 (`get_upcoming_obligations` → 450,000¢ due day 1, P1). Fixed-cash rent and crop-share settlement post balanced ledger entries at Night (P4). Auction wins create real leased parcels and fields. Work-order **activation now works for an owner operator** — `plant_field` returned an already-active WO bound to `W-owner` and a machine, and `activate_work_order` returned `alreadyScheduled:true` (P2). Lease notice/renewal deadlines are now surfaced in `Observation.deadlines` on a 60-day horizon (`src/farmbench/engine/observe.ts:1365-1381`).
- **Broken / dangerous now:** `create_lease` still creates **rent liability with no farmable land** (P2: fields 1→1, parcels 1→1). AUM `lease_pasture` still persists **zero rent** while its tool result advertises a positive amount. Worse, both a `create_lease {}` empty call and an AUM `lease_pasture` call create a zero-rent agreement whose `[0,0]` installments make `leaseRentNight` post a zero-amount ledger entry that **throws and aborts the night** (P3) — a new critical regression. There is still **no way to give notice or terminate**: the compliance writer key `filed:lease_notice:<day>` never matches the renewal reader key `lease_notice:<leaseId>:`, and the seeded lease lacks a `parcelId` so it never renews at all (P5: no `LEASE_RENEWAL` notice at day 185). Flex/crop-share leases are still **double-charged** (P4: base 450,000¢ + landlord share 500,000¢ in the same rent ledger), the default share is still 0.25 not 0.5, and the advertised 50/50 / trigger-flex / calibrated-rent helpers remain dead code. Tenant NAV still omits unpaid future rent. `irrigate_field` commits a water state with `lastIrrigationYearIndex` but no `lastIrrigationDay`, which fails a state invariant (P6). There is still no `get_lease_status` tool (`UNKNOWN_TOOL`, P1).
- **Profit:** unchanged and failing. The regenerated 365-day reference is **0/3 profitable** (seed 1: 27,486,000¢ → 21,936,166¢, profit −5,549,834¢; `docs/reference/scripted-year-baseline.json`). The grain-sale path was fixed (the driver now dries and delivers), so crop revenue books, but the year still loses ~$55k. No tenant-specific driver exists.

Net: a tenant can technically start, farm the seeded field, and settle rent, but the lease tech tree still contains landless-liability traps, a broken exit path, double-charged tenancy forms, a night-crash on zero-rent leases, and a water-state invariant bug — on top of a benchmark that does not clear rent. Detailed severity-ranked findings and exact file/symbol fixes are in `findings-and-fixes.md`.

### Probe evidence (all fixed seed `1`, no live model provider)

- **P1** — cold start: `get_run_config` → `configId: standard`; opening parcels/leases/fields as above; `get_upcoming_obligations` → `lease-rent-home_place_40-0-1`, 450,000¢, day 1; `get_observation` → `deadlines` empty at day 1 (lease notice day 185 is beyond the 60-day horizon); `get_lease_status` → `UNKNOWN_TOOL`.
- **P2** — `create_lease {leaseId:'TEST-LEASE',acres:80,annualRentCentsPerAcre:20000}` → OK with `annualRentCents:1,600,000`, `installments:[800000,800000]`, but fields and parcels both stayed at 1; `plant_field F-001 corn` → active `WO-001` with `operatorId:'W-owner'`; `activate_work_order` → OK `alreadyScheduled:true`.
- **P3** — `create_lease {}` → OK with `installments:[0,0]`; the following night threw `TypeError: ledger entry amount must be a positive safe integer`. `lease_pasture {animalUnitMonths:100,rateCentsPerAum:5000}` → OK with tool `annualRentCents:500,000` but persisted `acres:0, installments:[0,0]`; the following night threw the same error.
- **P4** — `settle_crop_share` with no `landlordSharePct` → 25% share (500,000¢ of 2,000,000¢). After one night the ledger held both `Lease rent home_place_40` (rent 450,000¢) and `Crop-share landlord home_place_40` (rent 500,000¢) — double charge.
- **P5** — `file_report {report_type:'lease_notice',filedDay:100}` wrote `filed:lease_notice:100`; advanced to day 185: no `LEASE_RENEWAL` notice and the lease was unchanged (`noticeDay:185`, `renewalDay:185`, no `parcelId`).
- **P6** — after `irrigate_field {fieldId:'F-001',mm:5}`, `state.water` was `{..., lastIrrigationYearIndex:0}` with no `lastIrrigationDay`; `assertSensingMarketingWaterState` threw `water.lastIrrigation date is invalid`.

## Findings at a glance

Status values: **FIXED** (verified current code), **PARTIALLY FIXED**, **still-open**. Full evidence in `findings-and-fixes.md`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| N1 | Critical | still-open (NEW) | Zero-rent lease (`create_lease {}`, AUM `lease_pasture`) makes `leaseRentNight` post a 0-amount ledger entry and crashes the night. |
| F1 | Blocker | still-open | `create_lease` creates rent liability with no parcel/field/ledger — pays to farm nothing. |
| F2 | Blocker | still-open | AUM `lease_pasture` persists zero rent and creates no grazing asset; tool result is decorative (and now crashes, N1). |
| F3 | Blocker | still-open | No way to give notice or terminate; writer/reader keys mismatch; seeded lease never renews; bad leases roll forward. |
| F4 | High | still-open | Flex/crop-share leases double-charged: base installments plus landlord share; no `structure` field. |
| F5 | High | still-open | Default share 0.25 not 0.5; 50/50, trigger-flex and calibrated-rent formulas are dead code; share revenue is caller-supplied. |
| F6 | High | still-open | Tenant NAV omits unpaid future rent; new `remainingContractedLeaseRentCents` helper is never wired into scoring. |
| N2 | High | still-open (NEW) | `irrigate_field` commits water with year but no day → state-invariant failure on leased fields. |
| F8 | High | still-open | Renewal ignores quoted rent and landlord score; `missedNoticeRecurrenceDay` returns day 550 (outside the crop year). |
| F7 | Medium | PARTIALLY FIXED | Lease notice/renewal deadlines now in observation (60-day horizon), but rent is still not a dated deadline and `get_lease_status` is absent. |
| F9 | Medium | still-open | `negotiate_lease` is a cosmetic discount that leaves installments stale; no `settle_lease_auction` tool. |
| F10 | High | still-open | Lease tools accept `{}` → 0-acre/0-rent agreement (now a night crash, N1). |
| F11 | Medium | FIXED | Owner-operated work orders now auto-bind and activate; leased fields are plantable. Residual: tile-drainage value leak, no `tenure` in field view. |
| F12 | Medium | still-open | CRP is owner-only; no dedicated `file_acreage_report` tool. |
| F13 | Blocker | still-open | No fixed-seed lease-only year is profitable (0/3 seeds); no profit floor; no tenant driver. |
| F14 | Medium | still-open | Doc drift: `validity-evidence.md` still says the script is profitable on one seed, contradicting the 0/3 artifact; `land-water.md` presents dead helpers as live. |
| F15 | Low | still-open | Dead/duplicated lease helpers and constants remain, including the newly added unused `remainingContractedLeaseRentCents`. |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1: zero-owned-acre opening, `get_run_config`, NAV with no land, payable wall, deadlines, tool discovery. |
| [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | Stage 2: cold-start leasing, `createLeaseAgreement` terms, fixed/flex/50-50/pasture, notice day, auction/renegotiation. |
| [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | Stage 3: leased parcels as fields, `plant_field`/work orders, water rights and drainage on leased ground. |
| [stage-4-rent-and-settlement.md](stage-4-rent-and-settlement.md) | Stage 4: `leaseRentDueToday`, installments, `settleDueCropShare`, flex/grazing settlement, payable-wall visibility. |
| [stage-5-renewal-and-exit.md](stage-5-renewal-and-exit.md) | Stage 5: notice day, renewal, missed-notice recurrence, renegotiation, auction settlement, exit dead ends. |
| [stage-6-compliance-and-acreage.md](stage-6-compliance-and-acreage.md) | Stage 6: acreage reports, FSA programs on leased acres, CRP exclusion, schema fallbacks. |
| [stage-7-profit.md](stage-7-profit.md) | Stage 7: can a fixed-seed 365-day lease-only year clear rent and leave cash/NAV positive. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings with exact file/symbol fixes and current status of every v1 finding. |

## Severity legend

- **Critical** — a normal public-tool call crashes Night settlement and aborts the season.
- **Blocker** — makes a profitable lease-only year impossible (rent with no land, no exit, unprofitable benchmark).
- **High** — silently rolls a bad lease forward, double/mis-charges rent, flatters tenant NAV, or fails a state invariant.
- **Medium** — dead/unreachable calibration, observability gaps, or a survivable but value-destroying path.
- **Low** — dead helpers, duplicated constants, minor drift risk.
