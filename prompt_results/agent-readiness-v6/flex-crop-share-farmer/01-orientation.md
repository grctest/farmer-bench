# Stage 1 — Orientation (before any deadline)

**Stage verdict: Partially functional.** All four orientation reads are exposed,
available in the opening state and return the structures the agent needs —
annual rent, installments, notice/renewal days, scheduled shares, auction
windows and renegotiation requests. Two observability defects matter to this
persona: `get_lease_status` hides already-passed but unpaid installments
(FCS-H1), and `get_upcoming_obligations` shows gross crop-share revenue / base
flex rent rather than the landlord-half payable (FCS-M1). No seed was probed.

## Public surface and exact schema

| Tool | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `get_lease_status` | `leasesToolEntries` order 29.6, `get_lease_status` | `*` / `leases` | generated read, 10 props: `lease_id`, `structure_id`, `days`, `fromDay`, `toDay`, `yearIndex`, `zone_id`, `notice_id`, `limit`, `dry_run` | source-verified (+ `docs/reference/tools/leases-4.json` committed-artifact) |
| `get_land_auctions` | `landAuctionsToolEntries` order 106 | `*` / `leases` | generated read, 8 props: `cursor`, `days`, `from_day`, `to_day`, `limit`, `year_index`, `zone_id`, `dry_run` | source-verified (+ `docs/reference/tools/leases-7.json` committed-artifact) |
| `get_observation` | `observeToolEntries` order 0, `readOnly:true` | `*` / `observe` | read surface includes `detail`/filters; `cashFlow`, `cashFlowAlerts`, `deadlines`, `alerts` in output | source-verified |
| `get_upcoming_obligations` | `financeToolEntries` order 26.5, `readOnly:true` | `*` / `finance` | hand-written: `horizonDays`/`horizon_days` (1..365), `dry_run` | source-verified |

## Complete trace

- **Registration / availability:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  (844–905) assembles both groups; duplicate names fail at 907–913;
  `#availableToolsForState` (1054–1088) admits reads in every phase and imposes
  no lease-domain prerequisite. `get_observation` is order 0 and phase `*` per
  `lat.md/tool-catalog.md`.
- **Handler:** `leases.ts#get_lease_status` (1900–1955) filters by
  `leaseId`/`lease_id`, returns each agreement with `structure`, `noticeFiledDay`,
  `leaseNoticeStatus(...)`, `upcoming` (day 1 / 215 amounts and `unpaid`) and
  `settlements: pendingLeaseSettlements(state, leaseId)`.
  `land-auctions.ts#get_land_auctions` (130–292) merges catalog lot definitions
  with recorded lots, adds `engineReserveCentsPerAcre`, deterministic
  `neighbourAuctionBids`, `windowCode`, `daysUntilClose`, and echoes
  `state.landAuctions.renegotiations` (279).
  `finance.ts#get_upcoming_obligations` (1153–1191) spreads
  `upcomingObligationItems(state, horizon)` plus named deadlines and co-op
  exposure.
- **Engine mutation:** none — all four are reads.
- **Scheduler / Night caller:** none; the wall is rebuilt per read from
  persisted state (`upcomingObligationItems`, `pendingLeaseSettlements`).
- **Persisted state / invariants:** agreements in `state.leases.agreements`
  (`lease-engine.ts#LeaseAgreement` 58–91), scheduled shares in `state.scheduled`,
  notices/markers in `programsState.applications`, lots/renegotiations in
  `state.landAuctions`; validated by `state/invariants.ts#assertStateInvariants`
  (127; lease checks 1417–1434, 1453–1477).
- **Observation / alert:** `observe.ts#buildObservation` (4013) publishes
  `cashFlow`, `cashFlowAlerts`, `deadlines`, `alerts` (4072–4075, 4679–4688);
  `get_upcoming_obligations` also carries `upcomingNamedDeadlines` and
  `planningDeadlines` (1171–1185).
- **Ledger / NAV:** reads only; the payable wall feeds
  `finance.ts#project_cash_flow` (1237–1251) and the high-severity finance alert
  when payables exceed cash (`lat.md/finance.md#Obligations, tax, and bankruptcy`).
- **Exact source symbols:** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`,
  `#leaseNoticeStatus`; `src/farmbench/engine/lease-engine.ts#pendingLeaseSettlements`;
  `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`;
  `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`;
  `src/farmbench/engine/observe.ts#buildObservation`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | One entry per tool, correct phase/domain; schemas introspected | Pass |
| Reachable | Available in opening state, all four in `*` or M/A/E, no domain/livestock gate | Pass |
| Executed | Pure handlers over persisted agreements, lots, scheduled items, ledger | Pass |
| Effective | Rent/installment/notice/share/auction/renegotiation data all present | Pass (except FCS-H1/FCS-M1 amounts) |
| Observable / recoverable | `noticeRequiredDay`, `noticeRecurrenceDay`, `enablingTool:'settle_crop_share'`, deadline alerts | Pass (FCS-L3: `noticeMissed` true early) |
| Settled / durable | Reads persist no state; underlying seams invariant-checked | Pass |
| Repeatable | Idempotent reads; no RNG/clock mutation | Pass |

## Persona-specific notes

- Opening lease from `scenario.ts#buildStartingState` (568–574) has no
  `structure` and therefore reads as `fixed`; it pays on days 1 and 215.
- `get_lease_status.settlements[].quotedLandlordCents` is a *quote* mirroring
  Night inputs (price, storage loss, other reservations may change the posted
  amount), exactly as `lat.md/land-water.md#Leases` describes.
- The same renegotiations are visible twice — through `get_land_auctions` and
  through `get_upcoming_obligations` named deadlines — but the decision tool
  they point to is broken (FCS-C1).
