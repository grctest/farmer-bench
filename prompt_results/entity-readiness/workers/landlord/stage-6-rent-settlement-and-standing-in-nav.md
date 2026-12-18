# Stage 6 — Payroll analogue: rent settlement and standing in NAV

**Verdict: Pass.** Fixed, grazing, flex and crop-share rent post once through balanced ledger entries, shortfalls accrue and dock the resolved landlord once, and holding NAV includes the landlord-standing bucket.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `settle_crop_share` (`leases.ts:1584-1890`), `get_lease_status` (`:1892-1956`), `get_upcoming_obligations`, `get_nav_breakdown`. |
| Reachable | Pass | No hidden state; flex/crop-share settlement requires an existing lease of that structure (creation gap is LL-02, not a settlement defect). |
| Executed | Pass | `leaseRentNight` uses `settlement:lease-rent:<id>:<year>:<day>` once keys; `settleDueCropShare` reserves/crops the lot and releases the schedule once. |
| Effective | Pass | `rent` debit / `cash` credit; flex floors at agreed annual rent; crop-share credits `crop_sales` for delivered bushels and debits `rent` for the landlord half. |
| Observable and recoverable | Pass | `lease_rent` deadlines with `get_upcoming_obligations` (`observe-alerts.ts:819-830`), `pendingLeaseSettlements` quotes, `CROP_SHARE_*` notices. |
| Settled and durable | Pass | Once keys and markers survive replay; `assertLedgerBalanced` passes; `postUncoveredObligation` books shortfalls. |
| Repeatable and economical | Pass | Two installments per year are independent; replay cannot double-post; profitability not inferred. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rent posts once | `postOnceKeyedLedgerEntry` with `rentOnceKey` (`finance/obligations-night.ts:412-416, 460-477`) | source-verified |
| Flex settlement | `leaseStructureSettlement` + `flexLeaseRentWithTriggerCents`, floors at `agreement.annualRentCents` (`lease-engine.ts:1187-1277`) | source-verified |
| Crop-share shares risk/revenue | 50/50 `cropShareSettlementCents`, graded quote via `cropShareLotPriceCents` → `settledLotPriceCents` (`lease-engine.ts:150-170, 1318-1391`) | source-verified |
| Shortfall has consequence | `postUncoveredObligation` + `lease:<id>:late:<year>:<day>` and -4 standing once (`obligations-night.ts:426-497`) | source-verified |
| Standing in NAV | `environmentalQualityBreakdown.landlordStandingCents`, `computeNav` holding basis, `scoreFarmRun` (`scoring.ts:655-660, 733-754, 1291-1313`) | source-verified |
| Cannot pay twice or skip silently | once keys + markers; `assertStateInvariants` installment check (`invariants.ts:1453-1477`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `settle_crop_share` (closed schema with `leaseId`/`lease_id`, `lotId`, `quantity`, ignored price/share keys), `get_lease_status` (`leaseId`/`lease_id`), `get_upcoming_obligations`, `get_nav_breakdown`.
- **Registration/availability predicate:** leases domain orders 29.5/29.6, `M/A/E` and `'*'`; dry-run enabled for `leases`.
- **Handler:** `settle_crop_share` validates agreement structure, lot unit/quantity, reserved bushels, no pending haul, engine quote; schedules the Night item.
- **Engine mutation:** scheduled item `CROP_SHARE_KIND` with stored funds keys; Night `settleDueCropShare` posts ledger entries and removes the schedule.
- **Scheduler/Night caller:** `leaseRentNight` and `crpRentalNight` in `createFinanceSystem` (`finance-system.ts:168, 177`); `settleDueCropShare` in `finance/lending-night.ts:130`.
- **Persisted state and invariants:** `state.ledger.postings`, `state.finance.cashCents`, `state.programsState.applications/funds`, `state.scheduled`; balanced ledger invariant.
- **Observation/alert:** `pendingLeaseSettlements` quoted landlord cents, `CROP_SHARE_SETTLED`/`SHORTFALL`/`BLOCKED` notices, `lease_rent` deadlines.
- **Ledger/NAV settlement:** `rent`/`cash`/`crop_sales`/`accounts_payable`/`fines` accounts; NAV bucket `landlordStandingCents = (score-50)*400` in holding basis only.
- **Exact source symbols:** `leaseRentNight`, `payableLeaseInstallmentCents`, `settleDueCropShare`, `cropShareSettlement`, `postLedgerEntry`, `environmentalQualityBreakdown`.

## Open findings

None in this stage. Creation-side gaps are LL-01/LL-02 (stage 9); observation recovery hint is LL-07 (stage 13). LL-13 (Low) notes the missing invariant for a vanished unpaid marker.

Runtime behavior was not re-probed; settlement wiring is source-verified.
