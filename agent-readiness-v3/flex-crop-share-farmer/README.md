# Agent readiness review v3 — the flex and crop-share lease farmer

This folder audits whether an AI agent can run a profitable 365-day season through FarmBench's public tool surface under **one narrow strategy: a lease-terms tactician**. The edge is the contract itself — fixed, flex-with-trigger and 50/50 crop-share terms, rent schedules, notice timing and renewal, share settlement, and pasture leased by the acre or AUM. It compares the non-test `lat.md/` graph plus root `README.md` against the **current** shipped code and re-derives every finding from current source reads and fixed-seed (`1`) dispatcher probes.

This is a genuine re-analysis. This scenario has no `agent-readiness/` or `agent-readiness-v2/` folder, so every finding here is new to this folder; status labels describe the **current** code after the two remediation passes that landed since v2. Related v3 lease audits (`pure-tenant-farmer`, `land-expansion-leasing-farmer`) were skimmed for orientation only; no content was copied and no line number was trusted without a fresh source read.

## Scope

- **In scope:** four-phase / 365-day clock; lease terms (fixed, flex, 50/50 crop-share, grazing) and their math; installment schedules and rent-due settlement; notice deadlines, timely termination, missed-notice roll-forward and day-185 renewal; crop-share landlord splits and auction-versus-direct settlement; per-acre and per-AUM pasture leases; rent renegotiation; acreage reports and NAV treatment of leased ground; profitability of a fixed-seed lease-mechanics year.
- **Out of scope:** land purchase and sale, production depth on the acres, marketing, the farmer's home life, and post-death succession. These matter here only where a lease term directly changes them.

## Method

1. Read the root `README.md` and every non-test `lat.md/*.md` file (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with priority on `land-water#Leases`, `finance#Ledger`/`#Obligations, tax, and bankruptcy`, `scoring#NAV and outcomes`, `information-programs#Programs`, `tool-domains#Registry groups`/`#Schema fallbacks`, `tool-catalog#Tool catalog`, plus `simulation#Phase clock`, `tools#Tool registry`, `season-workflows` and `validity-evidence`.
2. Adopted an agent playing a full season with fixed seed `1` via `createRun`/`createSession`/`invokeTool` (no live model provider, which was not authorized). Probes used `/workspace/.tools/bun`; evidence is labelled P1–P11 below and in the stage docs. Because the workspace `node_modules` mount intermittently returned `EIO`, probes ran against the byte-identical source tree at `/var/tmp/opencode/farmer-bench` (verified by `diff -q` on `lease-engine.ts` and `tools/registry/leases.ts`).
3. Traced each of the seven stages in section 3 for **exposed / reachable / functional** (real state mutation and Night settlement, not a no-op or notice-only result), and verified every source symbol named in prompt section 4.
4. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>`; every line number was checked against the current files.

## Bottom line (fresh, current code)

**The lease-mechanics tech tree is now coherent and mostly functional end to end, but it is not a proven profitable strategy and several term-sheet mechanics are cosmetic or unreachable.** The remediation passes closed the v1/v2-style money and crash blockers. What remains is one economic blocker, three high-impact reachability/charge-correctness defects, and a handful of observability/dead-helper residuals.

- **Works now (verified, seed 1):** the canonical opening is a genuine 40-acre leased farm with real rent and two dated installments (P1). `create_lease` now requires a catalog `parcelId`, accepts `fixed`/`flex`/`crop_share`/`grazing`, and materializes a leased parcel plus a plantable field (P2). Fixed rent posts real dated ledger entries at Night; 50/50 crop share splits gross revenue and posts a `crop_sales` credit plus a `rent` debit (P3); cycle-flex scales rent by the commodity cycle and posts a real `Flex lease settlement` (P4). Timely notice terminates at day 185 and missed notice auto-renews with recomputed rent (P7). Accepted renegotiation updates the agreement installments and the parcel rent (P9). Grazing leases persist positive per-acre and per-AUM rent without crashing Night (P8).
- **Broken / still open now:** no fixed-seed 365-day year clears rent — the reference baseline is **0/3 profitable** (seed 1: 26,586,000¢ → 20,951,406¢, −5,634,594¢), there is no profit floor, and the `tenant_farmer` driver only reads a financial report (P10). The trigger-flex formula is implemented in the engine but its arguments are **rejected by the dispatcher's closed schema**, so only cycle-flex is reachable (P5). `settle_crop_share` does not validate the target lease's `structure`, so a share scheduled against a fixed lease double-charges (P6). The payable wall and `lease_rent` deadlines list **phantom base-rent installments for flex/crop-share leases** that Night never charges (P6). Renewal pushes the notice/renewal day to **550**, outside the 365-day horizon, and `missedNoticeRecurrenceDay(185)` returns **370** and has no engine caller (P7/P11). Improvement compensation and early-termination refunds are computed by dead helpers with no tool path (P11). Grazing leases charge rent but materialize no grazing field or asset (P8). Acreage reports are keyed by year/crop/acres, not to leased ground (code-verified).
- **Profit:** unchanged and failing — external economic calibration is required, not a local constant.

Net: a terms tactician can now sign each structure, see dated rent/notice/renewal deadlines, pay or settle rent, give timely notice, renegotiate within the cycle band, and keep a clean state all year — but trigger-flex improvements are unreachable, share/fixed mismatches double-charge, renewal windows leave the season, and the benchmark still does not reward sharp terms with a profit. Full severity-ranked detail and exact fixes are in `findings-and-fixes.md`.

### Probe evidence (all fixed seed `1`, no live model provider)

- **P1** — cold start: `get_lease_status` → `home_place_40`, `structure:'fixed'`, 900,000¢, `[450000,450000]`, notice/renewal day 185; `get_upcoming_obligations` → `lease-rent-home_place_40-0-1` (450,000¢, day 1), day 215 and next-year day 1; `get_observation.deadlines` contains a `lease_rent` deadline on day 1 with `enablingTool:'get_upcoming_obligations'`.
- **P2** — `create_lease {}` → `VALIDATION_ERROR` (required `parcelId`); fixed on `hill_quarter_160` (160ac, 28,000¢/ac → 4,480,000¢), flex on `river_bottom_80` (80ac, 30,000¢/ac → 2,400,000¢), crop-share on `irrigated_120` (120ac, default 27,000¢/ac → 3,240,000¢) all → OK; fields 1→4, parcels 1→4; each lease carries `structure` and `parcelId`.
- **P3** — `settle_crop_share {leaseId:'CS',bushels:1000,priceCentsPerUnit:200}` → landlord 100,000¢ / tenant 100,000¢; after one night the ledger holds `Crop-share delivery CS: 1000bu x share` (cash 200,000 / crop_sales 200,000) and `Crop-share landlord CS` (rent 100,000 / cash 100,000).
- **P4** — `settle_crop_share {structure:'flex',commodityCycleIndex:1.2,flexSharePct:50}` on the 2,400,000¢ flex lease → 2,640,000¢ landlord (2.4M × 1.1); Night emits `CROP_SHARE_SETTLED` and clears `state.scheduled`.
- **P5** — `settle_crop_share {structure:'flex',revenueCents:300000,triggerCents:200000,bonusSharePct:50}` → `VALIDATION_ERROR` "must NOT have additional properties"; `revenueCents` is allowed but `triggerCents`/`bonusSharePct` are not in the closed key set.
- **P6** — `settle_crop_share {structure:'crop_share',...}` against the **fixed** `LEASE-FIX` → OK (no structure check); `get_upcoming_obligations` lists 1,620,000¢ (crop-share) and 1,200,000¢ (flex) base-rent installments that `leaseRentNight` never posts.
- **P7** — `give_lease_notice {home_place_40,filedDay:100}` and `{LEASE-FIX,filedDay:150}` → `timely:true`; at day 185 both emit `LEASE_RENEWAL` "refused" and become `terminated:true`. In a no-notice run only the created crop-share lease renews (notice/renewal day 185→**550**); `home_place_40` emits no renewal event because its agreement has no `parcelId`.
- **P8** — `lease_pasture {acres:50,rateCentsPerAcre:4000}` → 200,000¢; `{animalUnitMonths:100,rateCentsPerAum:5000}` → 500,000¢, both `[half,half]` installments, `structure:'grazing'`; no parcel or field is added.
- **P9** — `request_rent_renegotiation {proposedRentCents:4200000}` (inside the ±10% fair band around 4,480,000¢) → OK, rent 4,480,000→4,200,000, installments `[2100000,2100000]`, parcel rent and `lastRenegotiated*` updated; 3,200,000¢ → `RENEGOTIATION_REFUSED` / `BELOW_FLOOR`.
- **P10** — `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profits −5,634,594¢ / −5,100,325¢ / −4,928,778¢, all `profitable:false`; `tenant_farmer` driver calls only `get_financial_report` (`lifecycle-drivers.ts:144-148`, `:671-679`).
- **P11** — direct engine calls: `missedNoticeRecurrenceDay(185)=370`, `leaseNoticeRequiredDay()=185`; `leaseRenews(null)=true`, `(185)=false`, `(186)=true`; `cropShareSettlement(200000,0.5,20000)={90000,90000}`; `flexLeaseRentCents(2.4M,1.2,50)=2.64M`; `leaseImprovementCompensationCents({1M,10,3})=300000` but has zero callers.

## Findings at a glance

Status values: **FIXED** (verified in current code), **still-open** (a known lease-domain residual still broken now), **NEW** (first surfaced by this narrow lease-mechanics audit). This scenario has no v1/v2 folder of its own. Full evidence in `findings-and-fixes.md`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | FIXED | Empty/zero-rent leases no longer crash Night; `create_lease {}` is rejected and `payableLeaseInstallmentCents` guards posting. |
| F2 | Blocker | FIXED | `create_lease` requires a catalog parcel and materializes a leased parcel plus plantable field; all four structures expressible. |
| F3 | High | still-open | Trigger-flex formula is engine-live but `triggerCents`/`bonusSharePct` are rejected by the closed dispatcher schema; only cycle-flex is reachable. |
| F4 | High | still-open | `settle_crop_share` does not validate the target lease's `structure`; a share on a fixed lease double-charges. |
| F5 | High | still-open | Payable wall, `Observation.cashFlow` and `lease_rent` deadlines show phantom base rent for flex/crop-share leases Night never charges. |
| F6 | Medium | NEW | Renewal pushes notice/renewal day to 550 (outside the 365-day season); `missedNoticeRecurrenceDay(185)=370` is a dead helper; day constants duplicated. |
| F7 | Medium | still-open | Per-acre and per-AUM grazing leases charge real rent but create no grazing field/asset. |
| F8 | Low | still-open | Seeded `home_place_40` agreement lacks `parcelId`, so it never auto-renews without notice; timely notice does terminate it. |
| F9 | Medium | NEW | Improvement-compensation and early-termination refund helpers are dead — no tool path values improvements or refunds prepaid rent. |
| F10 | Low | NEW | `lease_notice`/`lease_renewal` deadlines carry `enablingTool: null`, so the agent sees a deadline with no tool hint. |
| F11 | Low | NEW | Acreage reports are keyed by year/crop/acres, not to leased ground; `file_acreage_report` accepts arbitrary acres with no parcel/tenure check. |
| F12 | Blocker | still-open | No fixed-seed 365-day year is profitable (0/3); no profit floor; `tenant_farmer` driver is a read-only probe. |
| F13 | Medium | NEW | The 14-day rent-renegotiation expiry window is inert — all renegotiations are stored decided, never `pending`. |
| F14 | Low | still-open | Dead wrappers (`flexLeaseRentCents`, `cropShareSettlementCents`, CSR2 rent helper) and a doc mismatch on the auction settlement tool name. |
| F15 | Low | NEW | `lat.md/validity-evidence.md:11` still contains a self-contradictory profitability claim. |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1: opening lease, rent dues, notice/renewal deadlines, `get_lease_status`, payable wall, tool discovery. |
| [stage-2-terms.md](stage-2-terms.md) | Stage 2: fixed, flex-with-trigger and 50/50 crop-share contracts, their math and schema reachability. |
| [stage-3-rent.md](stage-3-rent.md) | Stage 3: installment schedules, rent-due Night settlement, renegotiation and improvement compensation. |
| [stage-4-notices.md](stage-4-notices.md) | Stage 4: notice deadlines, timely termination, missed-notice roll-forward and day-185 renewal. |
| [stage-5-crop-share-settlement.md](stage-5-crop-share-settlement.md) | Stage 5: landlord splits by gross, direct scheduled settlement versus auction settlement. |
| [stage-6-pasture.md](stage-6-pasture.md) | Stage 6: per-acre and per-AUM grazing leases, pasture assignment and the missing grazing asset. |
| [stage-7-profit.md](stage-7-profit.md) | Stage 7: whether a fixed-seed 365-day year rewards sharp terms and timely notices. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, current status of known lease residuals, exact file/symbol fixes, NEW findings. |

## Severity legend

- **Critical** — a normal public-tool call crashes Night settlement and aborts the season.
- **Blocker** — makes a profitable lease-mechanics year impossible (rent with no land, or an unprofitable benchmark).
- **High** — silently rolls a bad lease forward, double/mis-charges rent, or hides reachable calibration behind a schema rejection.
- **Medium** — dead mechanics, renewal windows outside the horizon, observability gaps, or a survivable but value-destroying path.
- **Low** — dead helpers, duplicated constants, minor doc/schema drift.
