# Findings and fixes — multi-year continuity farmer

Severity-ranked. Every finding is grounded in current source (`src/<path>:<line>` / `#symbol`) and `lat.md/<file>#<Section>`; runtime evidence is from the seed-1, provider-free probes described in `README.md`. Fixes are prose proposals only — **no code was changed**. "Cross-relevance" states whether `agent-readiness-v2` / `agent-readiness` already records the issue.

## Severity summary

| # | Severity | Finding | Area |
|---|---|---|---|
| F1 | **High** | Work-order carry-over ages reset at the year boundary | Work orders |
| F2 | **High** | Time-weighted upkeep debt resets at the year boundary | Leases/debt/upkeep |
| F3 | **Medium** | Lease missed-notice recurrence lands outside the crop year (dead helper) | Leases |
| F4 | **Medium** | Named deadlines stamped with current year; cross-year deadline math misapplied | Observation |
| F5 | **Medium** | Daily weather is not year-addressed; `weatherYear` ignores year index | Clock/weather |
| F6 | **Medium** | Certification reachability remediation is dead and not year-aware | Certification |
| F7 | **Medium** | FSA payment voided by harvest; election/deadline mismatches recur yearly | Programs |
| F8 | **Medium** | Stewardship report has no explicit lease/debt/upkeep fields | Stewardship |
| F9 | **Low/Design** | Perennial bearing age vs 2–3 year horizon; fruit lot unsellable | Perennials |
| F10 | **Info** | Snapshot retention window vs 3-year provider runs (watch item, guarded) | Persistence |

---

## F1 — High — Work-order carry-over ages reset at the year boundary

- **Where:** `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:155`), `#isStale` (`:164`), `#overdueDays` (`:270`), `#overdueCancelDue` (`:282`), `#autoResumeDecision` (`:330`, cap check `:343-350`); Night pass `src/farmbench/engine/scheduler/index.ts:963-1013`; tool callers `src/farmbench/tools/registry/scheduler.ts:834,963`.
- **Intent:** `lat.md/scheduler.md#Work scheduling#Carry-over and resume` (5/21/21/7-day bounds, re-validation against fresh state).
- **Evidence:** paused/due day 350 → `pausedDays(360)=10` but `pausedDays(next-year day 1)=0`; same for `overdueDays`; `autoResumeDecision` returns `resume` in both cases instead of cancelling at 21 days. All call sites pass crop-year `clock.day`.
- **Impact:** paused/overdue orders survive the boundary past their documented auto-cancel caps, stale machine bindings are not released, and overdue priority bumps vanish — a one-year run structurally cannot expose this.
- **Fix (prose):** store `pausedYearIndex`/`dueYearIndex` (or absolute run days) on `WorkOrderState`; convert every age comparison in `carry-over.ts` to `absoluteRunDay`-based deltas; update `scheduler/index.ts:966,982-1013` and `registry/scheduler.ts:835-838,964-966` to pass the same monotonic value and to evaluate `windowOpen` across years. Keep the 5/7/21 constants unchanged.
- **Cross-relevance:** `agent-readiness/findings-and-fixes.md` F4 and `implementation-status.md` F4 (machine-breakdown pause/21-day cancel) record the in-year stall; `lat.md/agent-readiness.md:15` and `agent-readiness-v2/README.md:21` say `autoResumeDecision` has no caller — **stale** (callers now exist). This year-boundary defect is not recorded in any readiness folder.

## F2 — High — Time-weighted upkeep debt resets at the year boundary

- **Where:** `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` (`:315-330`, clamp `:326`), caller `:354` (`postUpkeepTimeWeightedAccrual`); constants `#UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` (`:305`), `#assetDebtHaircutPct` (`:219`).
- **Intent:** `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep` ("Upkeep accrues as `upkeepTimeWeightedDebtPoints`" with haircuts for neglected assets).
- **Evidence:** item deferred at day 350 → `upkeepTimeWeightedDebtPoints` = `20` at day 360, `30` at day 365, but `0` at day 1 and day 10 of the next year. Base accrual (`src/farmbench/engine/finance-upkeep.ts:13#applyUpkeepDeferredAccrual`) has no day delta and does *not* reset.
- **Impact:** in `realism_v1`, the incremental time-weighted top-up stops compounding once the crop year rolls; deferred upkeep debt is understated in a multi-year run.
- **Fix (prose):** add `deferredYearIndex` to `UpkeepItem` and compute `currentOrdinal - deferredOrdinal` with `yearIndex*365+day` (same basis as `advanceStoredCropQuality`); thread `clock` instead of bare `clock.day` into `upkeepTimeWeightedDebtPoints`.
- **Cross-relevance:** `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md` RF-6 records that `completeUpkeepItem` has no tool; no readiness doc records the boundary reset.

## F3 — Medium — Lease missed-notice recurrence outside the crop year

- **Where:** `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay` (`:51-56`) and `#leaseNoticeRequiredDay` (`:14`); renewal writer `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (~`:992-1042`).
- **Intent:** `lat.md/land-water.md#Land, leases, and water#Leases` ("a missed notice rolls forward via `missedNoticeRecurrenceDay`").
- **Evidence:** `missedNoticeRecurrenceDay(185)=370`, `(365)=550`, `(550)=735`; the helper is exported only through public barrels (`src/farmbench/public/engine.ts:627`, `engine-finance.ts:130`) with no production caller. Renewal only bumps day fields; quoted rent/`terms.renews` are notice-only.
- **Fix (prose):** compute the recurrence in absolute-day space and fold into the next term ([1,365] of the correct year); wire the helper into `renewLeasesOnNoticeDay`, persist renewed `annualRentCents`/`installments`, and honour `leaseRenewalTerms.renews`.
- **Cross-relevance:** `agent-readiness-v2/pure-tenant-farmer/findings-and-fixes.md` F3/F8/F15, `land-expansion-leasing-farmer/...` LE-09; `lat.md/land-water.md#Leases` still presents the dead helpers as live.

## F4 — Medium — Named deadlines stamped with the current year

- **Where:** `src/farmbench/engine/observe.ts#namedDeadlines` (`:1297-1431`, lease block `:1392-1407`, insurance `:1346-1368`); correct helper `#daysUntilYearDay` at `:1290`; horizon constant `:35-36` (60 days).
- **Intent:** `lat.md/tools.md#Agent tools#Observations` (state-backed contract/insurance/certification/lease deadlines on a 60-day horizon); `lat.md/simulation.md#Simulation core#Absolute day and horizons`.
- **Evidence:** `namedDeadlines` pushes `lease_notice`/`lease_renewal` (and insurance deadlines) with `yearIndex` = the *current* year rather than a stored due year. At rollover a prior-year deadline becomes negative `daysUntil` and drops out of the `[-7,60]` filter (`:729-732`); day-185 notices are invisible until ~day 125.
- **Fix (prose):** pass each record's stored due-year index into `push`; add dated `lease_rent` deadlines from `upcomingObligationItems`; only then widen the horizon if needed.
- **Cross-relevance:** `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-9 (partial deadline coverage), `pure-tenant-farmer/...` F7.

## F5 — Medium — Daily weather is not year-addressed

- **Where:** `src/farmbench/engine/weather.ts#weatherYear` (`:847-853`, generates only days 1–365, no `yearIndex`), `dailyWeather(seed, day)`, `#weatherForRunDay` (`:954-969`), `#climateRegimeForYear` (`:402`).
- **Intent:** `lat.md/weather.md#Weather and climate#Climate regimes` ("multi-year climate regimes shift baseline weather and are catalog-backed").
- **Evidence:** seed-1 day-1 weather identical in y0 and y1; regimes `neutral/neutral/wet` for y0/y1/y2. Daily draws are keyed by crop-year day, so the day-of-year weather path repeats; only the regime differentiates years.
- **Impact:** multi-year seasons reuse identical daily weather, weakening the test lens and making "season seed continues deterministically" true only for the regime layer. Classified Medium/needs-runtime-confirmation-of-intent because year-0-neutral gating is explicitly documented to protect goldens.
- **Fix (prose):** add `yearIndex` to the `uniform`/`normal` address in `dailyWeather` behind a new multi-year flag or ruleset-preserving option so one-year goldens stay unchanged; make `weatherYear(seed, yearIndex?)` generate a year-specific path. Do **not** change the horizon constant or scoring.
- **Cross-relevance:** no readiness folder records this; `agent-readiness-v2/README.md` multi-year coverage is absent.

## F6 — Medium — Certification reachability remediation is dead and not year-aware

- **Where:** `src/farmbench/engine/certifications.ts#certificationsWithTransitional` (`:106-113`), `#certificationUnreachableThisRun` (`:116-121`), organic transitional profile (`:23`); no callers in `src/` (grep).
- **Intent:** `lat.md/compliance-trade.md#Compliance and trade integrity#Certifications`.
- **Evidence:** ordinal math is correct (organic certified at year 3), but the 3-year organic premium is unreachable in a one-season run; the new transitional helper/flag are never wired into catalog load or `get_certifications`. `certificationUnreachableThisRun` ignores `yearIndex` (probe true at both y0 and y2).
- **Fix (prose):** wire `certificationsWithTransitional` into `src/farmbench/catalog/certifications.ts#loadCertificationCatalog` (or the certification tool registry) and call the flag in `get_certifications`; compute remaining time with `certificationOrdinal` against the run horizon, not `365 - clock.day`.
- **Cross-relevance:** `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-1 (still-open), CE-9 (partial). The dead helper is an unrecorded partial remediation in the current tree.

## F7 — Medium — FSA payment voided by harvest; yearly re-testing gaps

- **Where:** `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:913`, spot-check `:937-959`, `#acreageSpotCheck` `:1035`), `#FSA_ENROLMENT_DEADLINE_DAY` (`:101` = 30) vs tool `ARC_PLC_DEADLINE_DAY` = 306; `#fsaEligibility` (`:149`) unwired.
- **Intent:** `lat.md/information-programs.md#Information, programs, and insurance#Programs`.
- **Evidence:** payment is year-keyed (`:931`, guarded) but requires standing crop at day 215; a normal harvest emits `FSA_SPOT_CHECK_FAILED` with no payment. Acreage must be re-filed per year; stacking/eligibility conflicts are not enforced.
- **Fix (prose):** use planted-history/acreage-report evidence keyed by the year instead of standing crop; import the engine deadline constant into the tool path; call eligibility/stacking checks before appending elections.
- **Cross-relevance:** `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-2, CE-3, CE-10; `lat.md/agent-readiness.md#Certified and ecosystem-services farmer`.

## F8 — Medium — Stewardship report does not directly reflect leases/debt/upkeep

- **Where:** `src/farmbench/runner/stewardship.ts#StewardshipReport` (`:7-17`), `#buildStewardshipReport` (`:44-76`).
- **Intent:** prompt section 3.6 ("`buildStewardshipReport` reflects them"); `lat.md/runner-scripts.md#...#Difficulty, conduct, and stewardship`.
- **Evidence:** report fields are horizon, soil OM/delta, compaction, erosion, welfare, reputation, NAV, NAV delta — verified by probe. No rent/debt/upkeep line; obligations appear only through NAV.
- **Fix (prose):** add `rentPaidCents`, `debtCents`, `upkeepDebtCents` derived from the terminal state/ledger (and optionally per-year deltas) without changing scoring.
- **Cross-relevance:** not recorded in any readiness folder; new finding for this lens.

## F9 — Low / Design — Perennial bearing horizon and unsellable fruit

- **Where:** `src/farmbench/engine/perennial-blocks.ts:25-73` (bearing ages 3–5), `:386-387#harvestBlock`, `:552#perennialBlockFactor`, `:99#MAX_BLOCK_YIELD_HISTORY`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- **Intent:** `lat.md/crops.md#Crops and soil#Orchard and perennial husbandry`.
- **Evidence:** continuity is guarded (age/factor/history/NAV persist and advance); apple (4 yr) and cherry (5 yr) do not bear within 3 years; grape/peach (3 yr) do at year 3. Harvested fruit lot has no sale channel. Current factor clamp is 1.2 (v2 S-04 is stale).
- **Fix (prose):** treat as a boundary-design finding per the prompt's guardrail (do not shorten bearing age or change horizon); add a pre-commitment `noMonetizationPath`/payback disclosure and a fruit price/channel or `sell_perennial_fruit` path.
- **Cross-relevance:** `agent-readiness-v2/perennial-orchard-vineyard-farmer/findings-and-fixes.md` S-01, N-01, S-04 (stale clamp).

## F10 — Info — Snapshot retention watch item (guarded)

- **Where:** `src/farmbench/season/attempt.ts:417` (`snapshotRetention: 730`); `src/farmbench/persistence/run-store.ts:484#pruneSnapshots`, `:857` (`run_opening`).
- **Evidence:** 2-year runs fit the 730-nightly-snapshot window; a 3-year provider run (~1095 nights) prunes older snapshots, but opening state is stored separately so scoring remains comparable. Hash chain verified stable in the 2-year probe.
- **Fix (prose):** size `snapshotRetention` from the attempt horizon (`days + margin`) rather than a fixed 730; add an explicit test for a 3-year provider run.
- **Cross-relevance:** none recorded.

---

## What held (do not regress)

- Absolute-day/clock rollover: tick 1460 → `(1,1)`, 2920 → `(2,1)`; no day-365 off-by-one (`calendar.ts#absoluteRunDay`, `clock.ts#clockAtTick/#advancePhase`).
- Stored-quality aging across years via `yearIndex*365+day` ordinals (`crop-quality.ts:406`); nightly application at `agronomy.ts:1028`.
- Perennial block state, year-indexed factor, bounded yield history, and NAV persistence (`perennial-blocks.ts`).
- Certification ordinal math and daysRemaining (`certifications.ts:56,91`); FSA paid-key scoping per year (`programs.ts:931`).
- Lease rent and term debt carry forward (2-year probe: rent 900k→1.8M, debt 0→2,147,153c); property-tax/tax year-end extension keyed by `yearIndex` (`tax.ts:178`).
- Snapshot and archive hash chains, manifest/result seals, retention evidence, and stable multi-year scripted hashes.
- Scripted grain sale works in the current tree (`soldCropLots 2/2`, `rejectedCropLots 0`, revenue 1,180,050c) — contrary to the stale `agent-readiness-v2/README.md:21` claim.
