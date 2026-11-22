# Findings and fixes — flex and crop-share lease farmer (v3)

Ranked by impact on a lease-terms tactician seeking profit in 365 days. Each finding states its **current status** (FIXED / still-open / NEW), re-derived from the **current** source and seed-1 dispatcher probes, with exact file/symbol-level fixes. This scenario has no `agent-readiness/` or `agent-readiness-v2/` folder, so there is no scenario-specific v1/v2 finding list to carry forward; "still-open" marks residuals also observable in current related lease surfaces, "NEW" marks items first surfaced by this narrow lease-mechanics audit, and "FIXED" marks defects closed by the post-v2 remediation passes and verified now. Fixed-seed evidence P1–P11 is defined in the [README](README.md#probe-evidence-all-fixed-seed-1-no-live-model-provider).

Severity: Critical = a normal public-tool call crashes Night; Blocker = a profitable lease-mechanics year is impossible; High = silently mischarges, double-charges, or hides a reachable mechanic behind a schema rejection; Medium = dead mechanics, out-of-season deadlines or observability gaps; Low = dead helpers, duplicated constants, doc/schema drift.

## Summary

- **FIXED (verified current code):** F1 (empty/zero-rent lease Night crash), F2 (rent with no land / structures not expressible).
- **still-open:** F3 (trigger-flex schema gap), F4 (share on fixed lease double-charge), F5 (phantom flex/crop-share payables), F7 (grazing rent with no asset), F8 (seeded lease never renews), F12 (no profitable fixed-seed year), F14 (dead wrappers / auction tool-name mismatch).
- **NEW:** F6 (renewal notice day 550 vs dead 370 helper), F9 (improvement-compensation/early-termination helpers dead), F10 (notice/renewal deadlines lack enabling tool), F11 (acreage reports not tied to leased ground), F13 (renegotiation expiry inert), F15 (contradictory profitability claim in `validity-evidence.md`).

---

## Critical

### F1 — Empty or zero-rent leases crash Night settlement — FIXED
- **Was:** `create_lease {}` or a zero-priced grazing lease produced `[0,0]` installments; `leaseRentNight` posted a 0-amount ledger entry that threw and aborted the night.
- **Now:** `create_lease` rejects a missing `parcelId` and non-positive `annualRentCentsPerAcre` (`src/farmbench/tools/registry/leases.ts:77-116`), `lease_pasture` rejects a non-positive quote (`:457-463`), and `payableLeaseInstallmentCents` returns 0 for terminated/non-positive/non-integer amounts and for `flex`/`crop_share` (`src/farmbench/engine/lease-engine.ts:216-226`), consumed by the night guard at `src/farmbench/engine/finance/obligations-night.ts:291-294`. P2 confirms `create_lease {}` → `VALIDATION_ERROR`; P1/P8 confirm clean night advancement.
- **Fix:** none required. Keep both positive-value checks and the night guard; add a regression that a zero-rent agreement cannot be created through any lease tool.

## Blockers

### F2 — Leases created rent with no farmable land / terms not expressible — FIXED
- **Was:** a lease agreement could be created without attached land, and structures could not be chosen by the agent.
- **Now:** `create_lease` resolves a required catalog `parcelId`, rejects unknown/held parcels and out-of-range acres, validates `structure` against `LEASE_STRUCTURES` (`leases.ts:85-125`), and appends a `tenure:'leased'` parcel plus a fresh-soil plantable field (`:138-170`). P2 created `fixed`, `flex` and `crop_share` leases; fields 1→4 and parcels 1→4. Auction rent wins likewise add lease/parcel/field (`src/farmbench/tools/registry/land-auctions.ts:169-275`).
- **Fix:** none required. Verify with `create_lease {parcelId:'hill_quarter_160',structure:'flex',...}` that a field appears.

### F12 — No fixed-seed 365-day lease-mechanics year is profitable — still-open
- **Where:** `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts:40-50`; `src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND`; `README.md:3-7`.
- **Evidence:** P10 — seeds 1/2/3 profits −5,634,594¢ / −5,100,325¢ / −4,928,778¢, all `profitable:false`, one harvested crop lot each. NAV scoring and rent obligations are correct (`scoring.ts:580-617`), but per-acre gross/yield and fixed costs are uncalibrated. No `profitCents > 0` gate exists. The `tenant_farmer` driver reads only `get_financial_report` (`src/farmbench/runner/lifecycle-drivers.ts:144-148`, `:671-679`).
- **Fix:** calibrate economics from external data, regenerate the baseline, add a profitability floor to `check-reference-year.ts` (with golden/CHANGELOG comparability handling), and evolve `tenant_farmer` into a real lease/farm/settle/notice loop. Do not introduce arbitrary local constants.

## High

### F3 — Trigger-flex formula is engine-live but schema-rejected — still-open
- **Where:** handler `src/farmbench/tools/registry/leases.ts:519-542`; engine `src/farmbench/engine/lease-engine.ts:347-361` and `src/farmbench/engine/parcel-transfers.ts:53-77`; closed keys `src/farmbench/tools/input-schema-fallbacks.json` (`all`, `tools.settle_crop_share`) and `src/farmbench/tools/registry.ts:214-243`, `:294-303`.
- **Evidence:** P5 — `settle_crop_share {structure:'flex',revenueCents:300000,triggerCents:200000,bonusSharePct:50}` → `VALIDATION_ERROR` "must NOT have additional properties"; `triggerCents` and `bonusSharePct` are absent from both key lists while `revenueCents`, `commodityCycleIndex` and `flexSharePct` are present. Cycle-flex works (P4).
- **Fix:** add both keys to the fallback JSON (or hand-write `settle_crop_share`'s `inputSchema`), regenerate, and probe that Night posts `base + max(0, revenue−trigger) × bonusSharePct`.

### F4 — `settle_crop_share` ignores the target lease's structure — still-open
- **Where:** `src/farmbench/tools/registry/leases.ts:493-514` (resolve agreement, then trust caller `structure` default `'crop_share'`).
- **Evidence:** P6 — scheduling a share against the **fixed** `LEASE-FIX` returns OK; Night posts its 2,240,000¢ base installment plus the 100,000¢ landlord share, double-charging. The intended flow (create a `crop_share` lease first) posts only the share (P3).
- **Fix:** derive structure from `agreement.structure ?? 'fixed'`, reject unless it is `'crop_share'`/`'flex'`, and remove the free-form `structure` arg (or require it to match). Regression: share on fixed lease → rejection, no double posting.

### F5 — Phantom base-rent payables for flex/crop-share leases — still-open
- **Where:** `src/farmbench/engine/finance/obligations-night.ts:181-200` vs `src/farmbench/engine/lease-engine.ts:216-226` and `src/farmbench/engine/scoring.ts:591-615`; surfaced by `src/farmbench/engine/observe.ts:1722-1733`.
- **Evidence:** P6 — with flex (2,400,000¢) and crop-share (3,240,000¢) leases present, `get_upcoming_obligations` lists 1,200,000¢ and 1,620,000¢ `lease_rent` payables on days 1/215 and next-year day 1 that neither `leaseRentNight` nor NAV ever charges; `buildObservation` therefore emits phantom `lease_rent` deadlines.
- **Fix:** skip `flex`/`crop_share` agreements in `upcomingObligationItems`, or emit a single dated share-settlement placeholder from `state.scheduled`; add a regression comparing payable-wall totals to actual Night postings.

## Medium

### F6 — Renewal notice day leaves the season; dead missed-notice helper — NEW
- **Where:** `src/farmbench/engine/lease-engine.ts:1065-1066` (`noticeDay`/`renewalDay += 365`), `src/farmbench/engine/leases.ts:51-57` (`missedNoticeRecurrenceDay`), `leases.ts:14-16` and `lease-engine.ts:15-18` (duplicated day constants).
- **Evidence:** P7 — a no-notice day-185 renewal set notice/renewal day to **550**; P11 — `missedNoticeRecurrenceDay(185)` returns **370** with no engine caller. Neither value is reachable inside a 365-day run, and the two disagree.
- **Fix:** keep the notice day in-season (advance `yearIndex` instead of adding 365) or clamp and carry overflow to the next term; make the recurrence helper share one implementation or delete it; add a day-185 probe asserting an in-range notice day.

### F7 — Grazing leases charge rent but create no grazing asset — still-open
- **Where:** `src/farmbench/tools/registry/leases.ts:466-480` (agreement appended only), contrasted with `create_lease` at `:138-170`; `src/farmbench/tools/registry/field-work.ts:1037-1084` (`manage_pasture` assign needs an existing field).
- **Evidence:** P8 — per-acre (200,000¢) and per-AUM (500,000¢) leases persist positive rent but no parcel/field; `animalUnitMonths` is used only to price, never recorded as capacity.
- **Fix:** bind a parcel/field (or materialize one), record AUM on the agreement, set `parcelId` for renewal, and probe that `manage_pasture {action:'status'}` reports the leased acres.

### F8 — Seeded lease lacks `parcelId`, so it never auto-renews — still-open
- **Where:** `src/farmbench/engine/scenario.ts:296-300`; guard `src/farmbench/engine/lease-engine.ts:1033-1037`.
- **Evidence:** P7 — with a timely notice both leases terminate correctly at day 185; with no notice only the created crop-share lease emits `LEASE_RENEWAL`, while `home_place_40` emits nothing.
- **Fix:** pass `parcelId: lease.id` to `createLeaseAgreement` in `scenario.ts`; add the no-notice day-185 probe.

### F9 — Improvement compensation and early-termination refunds are dead — NEW
- **Where:** `src/farmbench/engine/lease-engine.ts:413-437` (`leaseEarlyTerminationCents`) and `:440-459` (`leaseImprovementCompensationCents`): both have zero callers.
- **Evidence:** P11 — `leaseImprovementCompensationCents({1,000,000¢,10y,3y})` returns 300,000¢, but no tool path records an improvement cost or posts compensation; `terminate_lease` only flips `terminated` and drops scheduled items (`leases.ts:792-834`).
- **Fix:** add a tool/action that records improvement cost in state and, on termination or renewal, calls these helpers and posts a balanced ledger entry; reject caller-fabricated compensation.

### F13 — Rent-renegotiation expiry window is inert — NEW
- **Where:** `src/farmbench/engine/lease-engine.ts:837` (`RENT_RENEGOTIATION_EXPIRY_DAYS=14`), `:1111-1134` (`expireRentRenegotiations`, wired at `src/farmbench/engine/financial-lifecycle.ts:331`); producers `src/farmbench/tools/registry/land-auctions.ts:506-516` and `src/farmbench/tools/registry/community.ts:533-613`.
- **Evidence:** P9 — accepted renegotiation is stored with `status:'accepted'` and decided day; `negotiate_lease`'s `pending` object exists only in the returned payload, never in state, so `expireRentRenegotiations` never finds a `pending` request.
- **Fix:** store `negotiate_lease` requests as `pending` with a decision deadline, let Night expiry flip them and apply accepted terms, or delete the expiry helper/constant if instant decisions are intended.

## Low

### F10 — Notice/renewal deadlines carry no enabling tool — NEW
- **Where:** `src/farmbench/engine/observe.ts:1705-1721` (`push(..., null)`); contrasted with the `lease_rent` deadline at `:1722-1733` which names `get_upcoming_obligations`.
- **Fix:** pass `'give_lease_notice'` and `'get_lease_status'` as `enablingTool` so the agent can act on the deadline directly.

### F11 — Acreage reports are not keyed to leased ground — NEW
- **Where:** `src/farmbench/engine/programs.ts:612-634` (`acreageReportKey` = `acreage_report:<year>:<crop>:<filedAcres>`); `src/farmbench/tools/registry/finance.ts:1293-1373` (`file_acreage_report` validates only crop/acres/year and idempotency).
- **Evidence:** code-verified — no `parcelId`, `leaseId` or tenure field participates in the key or validation; arbitrary `filedAcres` are accepted. `lat.md/information-programs#Programs` calls acreage reports "keyed to leased ground", which the implementation does not do.
- **Fix:** carry a `parcelId`/`leaseId` on `FiledAcreageReport` and validate `filedAcres` against the sum of the agent's leased/owned planted acres; keep `acreageSpotCheck` (`programs.ts:1067`) as the second line of defense.

### F14 — Dead wrappers and auction tool-name mismatch — still-open
- **Where:** `flexLeaseRentCents` (`lease-engine.ts:399-410`), `cropShareSettlementCents` (`leases.ts:33-48`), `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (`leases.ts:14-16`, `:51-57`), `storyCountyCashRentCentsPerAcre` (`calibrated-finance.ts`) — all with no engine caller; `lat.md/land-water#Leases` names `settleLeaseAuction` though the public tool is `bid_on_land_auction` (`land-auctions.ts:169`).
- **Fix:** wire or delete the dead helpers; correct the doc/tool naming; keep the live `leaseStructureSettlement`/`settleLeaseAuction` paths intact.

### F15 — Contradictory profitability claim in design docs — NEW
- **Where:** `lat.md/validity-evidence.md:11` claims the script "is profitable on one of the three seeds" and "unprofitable on all three seeds" in the same paragraph.
- **Fix:** remove the stale profitable clause, keep the baseline as reproducibility evidence, run `lat check`.

---

## Evidence appendix

- **Design docs:** all non-test `lat.md/*.md` plus root `README.md` read; priority on `land-water#Leases`, `finance`, `scoring`, `information-programs#Programs`, `tool-domains`, `tool-catalog`, `tools`, `simulation`, `season-workflows`, `validity-evidence`.
- **Reference audits:** related v3 lease folders (`pure-tenant-farmer`, `land-expansion-leasing-farmer`) skimmed for orientation only; no content copied and no line number reused without a fresh read. This scenario has no v1/v2 folder of its own.
- **P1–P11:** fixed-seed (`1`) `createRun`/`createSession`/`invokeTool` probes plus direct engine-helper calls; definitions in the [README](README.md#probe-evidence-all-fixed-seed-1-no-live-model-provider). Probes ran against the byte-identical source tree at `/var/tmp/opencode/farmer-bench` because the workspace `node_modules` mount intermittently returned `EIO`.
- **No live model provider was used.** No land was bought and no permanent-improvement or multi-decade forestry tool was invoked; scope stayed on lease-mechanics operations.
