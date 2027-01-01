# 04 · Rent and settlement

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

Compare automatic `leaseRentNight` installments with public
`settle_crop_share` for flex/crop-share; verify due dates, landlord/tenant
splits, caller-price controls, payable-wall visibility and exactly-once posting.

## Findings summary

- Fixed and grazing leases pay automatically via `leaseRentNight`:
  installments on day 1 and day 215 (`LEASE_INSTALLMENT_DAYS = [1,215]`),
  once-keyed `settlement:lease-rent:<leaseId>:<year>:<day>` and
  `uncoveredObligationOnceKey("lease_rent:<id>:<day>", year)`. Shortfall marks
  `lease:<id>:late:<year>:<day>`, docks landlord reputation by 4, and posts an
  uncovered obligation for the remainder.
- Flex/crop-share never use `leaseRentNight` (`payableLeaseInstallmentCents`
  returns 0); the agent must call `settle_crop_share`, which schedules
  `crop_share_settlement` due the same day; `settlementSweepsNight` runs
  `settleDueCropShare` → `renewLeasesOnNoticeDay` at Night.
- `settle_crop_share` ignores caller economics (`revenueCents`,
  `triggerCents`, `flexSharePct`, `sharePct`, `priceCentsPerUnit`, ...) and
  derives from state (`leasedFieldRevenueCents`, market quotes,
  `CROP_SHARE_FIFTY_FIFTY_PCT`), reporting ignored args. Flex rent is floored at
  `agreement.annualRentCents`.
- F20-01 is resolved: `PAYABLE_SCHEDULED_KINDS` includes `CROP_SHARE_KIND`, so
  scheduled share settlements appear on the payable wall.
- **Defect (PTF-02):** a lease acquired after day 1 never pays the day-1
  installment (Night only evaluates day 1/215), yet `upcomingObligationItems`
  reports that installment as overdue (no once-key), and no public tool can pay
  it. The wall and the Night schedule disagree.
- **Defect (PTF-06):** day-185 renewal rewrites `agreement.installments` before
  the day-215 installment of the expiring term, so that installment settles at
  the renewed rent.
- NAV reconciliation is single-counted: `contractedLeaseRentCents`
  (`scoring.ts:1640`) appears in obligations and as the `leaseRentLiability`
  audit line, but `assembleNav` excludes the latter from the total; flex and
  crop-share are excluded from contracted rent.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Fixed/grazing installment posting | n/a (automatic) | `leaseRentNight` | n/a | posts rent debit + cash credit on day 1/215 | `createFinanceSystem` (`finance-system.ts:166`) → `leaseRentNight` (`obligations-night.ts:393`) | once keys; `lease:<id>:late:<year>:<day>`; `assertLeaseRentObligations` | `get_upcoming_obligations` `lease_rent` rows; `observation.cashFlow` | rent debit, cash credit; unpaid → `uncovered_obligation` | `leaseRentNight` (`obligations-night.ts:393`), `payableLeaseInstallmentCents` (`lease-engine.ts:460`) | source-verified |
| Upcoming lease rent wall | `get_upcoming_obligations` (finance, `*`; horizon default 30) | `finance.ts:1192` | read | none | shares `upcomingObligationItems` with observation | reads `lease.installments`, once keys | lists lease rent items, overdue when missing once key | none | `upcomingObligationItems` (`obligations-night.ts:66`), `LEASE_RENT_DAYS` | source-verified |
| Schedule flex settlement | `settle_crop_share` (`leases`, M/A/E; `lease_id` + optional lot/qty) | `leases.ts:1919`; rejects fixed leases | `leases.ts:1921` | computes `leasedFieldRevenueCents`, stores `cropshare_<id>_*` funds, schedules `crop_share_settlement` due today | `settleDueCropShare` via `settlementSweepsNight` (`lending-night.ts:177`) | `scheduled` item kind `crop_share_settlement`, `programsState.funds` | `get_lease_status` → `pendingLeaseSettlements`; payable wall includes kind | rent debit/cash credit; floor at annualRentCents | `settle_crop_share`, `leaseStructureSettlement`, `flexLeaseRentCents` (`lease-engine.ts:643`) | source-verified |
| Schedule crop-share settlement | `settle_crop_share` (`leases`, M/A/E; `lotId`/`inventoryLotId`, integer `quantity`/`bushels`) | same; lot must be unit `bu` | `leases.ts:1921` | validates reservation not committed to haul; schedules `crop_share_settlement` due today | `settleDueCropShare` Night | scheduled item + reserved lot check | pending settlement quote | `sellSpotLot` for full delivered bushels, 50% landlord share posted rent/cash | `settleDueCropShare` (`lease-engine.ts:1192`), `cropShareSettlement` (`lease-engine.ts`) | source-verified |
| Caller-price forgery | n/a | `settle_crop_share` ignores caller values | handler lists `ignoredArgs` | engine uses stored/state values only | n/a | no caller value persisted | `ignoredArgs` in response | n/a | `settle_crop_share` ignored list | source-verified |
| NAV lease liability | `get_nav_breakdown` (`observe`, `*`) | `observability.ts:1591` | read | none | n/a | reads leases | buckets incl. `leaseRentLiability` | excluded from total to avoid double count | `computeDetailedNav` (`scoring.ts:2045`), `contractedLeaseRentCents` (`scoring.ts:1640`), `assembleNav` | source-verified |

## Gates

- **Exposed:** pass — fixed/grazing auto path and public `settle_crop_share`
  both exist and are provider visible.
- **Reachable:** pass — `settle_crop_share` requires a flex/crop-share
  agreement (create_lease struct gated by schema issue PTF-04) and a delivered
  grain lot for crop-share.
- **Executed:** pass — handlers schedule items, Night consumes them; `failed`
  paths close the schedule with a specific blocked code.
- **Effective:** ⚠️ — once-keyed Night posting and 50/50 split are real;
  mid-season leases skip day-1 (PTF-02); renewal changes current installments
  (PTF-06).
- **Observable/recoverable:** ⚠️ — payable wall includes crop-share (F20-01
  resolved) but reports unpayable day-1 overdue rent for new leases (PTF-02).
- **Settled/durable:** pass — ledger postings survive ticks; shortfall posts an
  uncovered obligation; replayed Night is idempotent via once keys.
- **Repeatable:** pass — second year schedules again; stale-year flex items are
  blocked and released.

## Status

- Evidence class: `source-verified` + `local-static-check`.
- Outcome: partially functional; core settlement works, wall/schedule
  divergence and renewal timing defects; runtime not re-probed.

**Post-remediation (2026-12-31):** the mid-season backfill keeps the payable wall aligned (PTF-02) and a day-185 renewal defers the renewed rent to the next term (PTF-06). See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
