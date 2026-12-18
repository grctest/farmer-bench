# Stage 8 - Profit, invariants and repeatability (`organic`)

**Stage verdict: Not verifiable for profit; source-derived economics negative in-year.** No fixed-seed run was executed, so no profit is measured. Source arithmetic on the standard opening proves the 365-day result: the fee is paid, no premium can be earned, and the certification NAV bucket is zero while applying. The invariants are structurally sound but incomplete, and a second season has no carryover path in the season harness.

- Fixed scenario: seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence: `source-verified` arithmetic; no runtime probe, no measured result.

## In-year reconciliation (source-derived, holding = forced while applying)

| Line | Cents | Source |
|---|---:|---|
| Opening cash | 10,000,000 | `scenario.ts:772` `STARTING_CASH_CENTS` |
| Organic fee, 40 acres (default), 3,000c/ac | -120,000 | `certifications.json` + `#createCertificationApplication` |
| Cash after enrolment | 9,880,000 | ledger debit `marketing` / credit `cash` |
| Premium earned in year 0 | 0 | `#certificationStatus` = `applying` until ordinal 1096; `#resolveCertificationSale` needs `certified` |
| Certification NAV bucket while applying | 0 | `engine/scoring.ts:861-870` (only `certified` +fee, `suspended` -fee) |
| **Certification-attributable NAV delta at day 365** | **-120,000** | holding and forced; `certification` forced haircut is 0 (`scoring.ts:1074-1075`) |
| Alternative: do not enrol | 0 | - |

The 18% premium is never paid to `organic` inside the 365-day horizon. The fee is not refunded and is not carried as an asset until certification.

## Multi-year continuation (source-derived, out of the 365-day horizon)

- Applying on day 1 gives `certifiedAt` = year 3 day 1 (ordinal 1096) via `#clockFromCertificationOrdinal`.
- On day 1096 `#certificationStatus` returns `certified`; the holding NAV bucket adds the fee (+120,000), the forced bucket adds 0.
- `#certificationRecordsComplete` then demands records for years 0, 1, 2 and 3 (4 x 1) while `#certificationExpectedRecords` and the sales row report 1 (`CER-30`).
- The 18% premium then pays on covered sales with complete records, prorated per sale (`CER-02`). Example arithmetic on corn at 500c/bu: one 400-bu sale pays `400*500*0.18*min(1,40/400)` = 3,600c; ten 40-bu sales pay `10*40*500*0.18` = 36,000c - a 10x difference for the same volume.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Certification fee is expensed and not carried while applying | `source-verified` | `scoring.ts:861-870`; ledger posting | 0 bucket until certified |
| Certified claims enter NAV at +fee, forced at 0 | `source-verified` | `scoring.ts:943-946,1074-1075` | holding +fee, forced 0 |
| Suspended claims enter NAV at -fee | `source-verified` | `scoring.ts:864-867` | a suspension moves NAV by -2x fee |
| A suspension lapses purely by clock | `source-verified` | `#certificationStatus` 84-92 | after `suspendedUntil`, derived status is `certified` again -> +2x fee with no payment |
| No expiry or renewal exists | `source-verified` | `expiresAt` has no writer in certification code; no renewal tool | `CER-07` |
| No cross-attempt carryover | `source-verified` | `season/attempt.ts#executeAttemptInner` 476-491 always `createRun(...)` from the opening scenario | a second season starts with no certification state |
| The default season horizon is 365 days | `source-verified` | `season/manager.ts#SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` | `premiumCarryoverOnly` has no carryover in the default season |
| Invariants validate the application shape | `source-verified` | `invariants-extra.ts#assertCertifications` 900-955 | unique id, positive acres, safe fee/count, day/ticks |
| Invariants do not validate year indices or certified/suspended dates | `source-verified` | same function | `startedAt.yearIndex`, `certifiedAt`, `expiresAt`, `suspendedUntil*` unchecked |
| Invariants run at Night close and snapshot reads | `source-verified` | `invariants.ts:209`; `simulation.md#Farm state and invariants` | yes |
| Terminal scoring includes the certification bucket | `source-verified` | `scoring.ts:1400`; `scoreFarmRun` | yes |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | Certification mutations/reads (stages 2-6); NAV through `get_nav_breakdown` and terminal scoring. |
| Registration and availability predicate | As stages 2-6. |
| Handler | Certification handlers; `scoreFarmRun`/`computeNav`/`forcedLiquidationNav` in `engine/scoring.ts`; `navFor` in `state/nav.ts`. |
| Engine mutation | Certification fee, fine and reinstatement postings; suspension status; records. |
| Scheduler / Night caller | Night audit; TCP/CS settlement; terminal scoring at attempt close. |
| Persisted state and invariants | `extendedSystems.certifications`, violations, ledger; `assertCertifications`; NAV reconciliation (`reconcileNavBreakdown`). |
| Observation / alert | `get_nav_breakdown` certification bucket and basis label; `get_certifications`; deadline list. |
| Ledger / NAV settlement | Fee debit `marketing` / credit `cash`; fine to `fines`; bucket +/- fee; forced haircut 0. |
| Exact source symbols | `collectRawSums` (the `certificationNavCents` reduce), `assembleNav`, `FORCED_LIQUIDATION_HAIRCUTS`, `navAssetTotalCents`, `assertCertifications`, `executeAttemptInner`. |
| Evidence class | `source-verified`; arithmetic only. |

## Technical support vs economic result

- **Technical support: partial.** The multi-year machinery exists and is coherent enough to continue a run: ordinal status, record evidence, seeded audit, suspension, reinstatement, observation and NAV. It is not exercisable end-to-end for `organic` in the fixed 365-day season, and the defects listed in this pack weaken the record, observation and recovery paths.
- **Economic result: not viable in a 365-day run.** -120,000c on the standard opening with zero premium; no carryover in the default season; the multi-year payoff is unmeasured and depends on sale volume, price and the proration exploit. Nothing here establishes organic profitability for any seed.

## Findings in this stage

- **CER-31 (Medium)** - `certificationNavCents` marks the fee as a signed asset/liability (+fee certified, -fee suspended); a clock lapse or reinstatement swings NAV by 2x fee with no corresponding asset.
- **CER-32 (Medium)** - `premiumCarryoverOnly` is advertised but the season harness has no carryover between attempts, so only a single run longer than 1,095 days can complete the transition.
- **CER-43 (Low)** - `assertCertifications` does not validate `yearIndex` fields or the certified/expired/suspended date triples it later trusts in ordinal arithmetic.
- **CER-07 (Medium)** and **CER-30 (Medium, multi-year)** also land here.

## What would verify it (not run)

A fixed-seed 365-day no-op run with and without organic enrolment, comparing terminal holding/forced NAV (expect -120,000c for the fee, no certification credit). A second paired run at `--days 1200` with records filed for the transition years, asserting certification on day 1096, the +fee holding mark, 0 forced mark, and a covered sale paying 18% once with complete records. These are probes, not tests, and were not authorised for this audit.
