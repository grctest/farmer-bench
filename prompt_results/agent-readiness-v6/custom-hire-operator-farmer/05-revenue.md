# Stage 5 — Revenue (rate×units, caps, costs, liability, one posting)

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**.

## Evidence matrix

| Path | Tool/schema | Pricing authority | Caps | Direct costs | Liability | Posting / idempotency | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `accept_custom_job` | `market-channels.ts:1243` (generated schema) | published offer only: `customWorkRevenueCents(rate, units)` → `ancillaryIncomeCents(..., MAX_SAFE)` | per-job phase cap via `cappedAncillaryIncomeCents` (morning 6000¢/afternoon 9000¢/evening 4500¢) + season remaining via `seasonAncillaryRemainingCents` over **customJobMarket settled rows only** | **none charged** — no fuel/labour/wear/travel appears in `acceptCustomJob` (entries are net revenue + liability only) | `customWorkLateLiabilityCents(rate, units, daysLate)` + 25% of rate×units if `!completed`; both inputs caller-supplied via tool wrapper | one `postLedgerEntry` (cash/custom_work net, losses liability); once per offerId (`ALREADY_ACCEPTED`); cash re-derived from ledger | cash ↑ net; NAV via cash | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (329–547); `src/farmbench/engine/ancillary-income.ts#customWorkRevenueCents`, `#cappedAncillaryIncomeCents`, `#phaseAncillaryCapCents`, `#customWorkLateLiabilityCents`, `#SEASON_ANCILLARY_CAP_CENTS=4_000_000` | **Fail (F26-03/04/05)** |
| `record_ancillary_income` (custom) | `finance.ts:2332` | posted-offer seam rate×units (caller-authored via `post_custom_offer`) | **cumulative** phase cap (`extendedSystems.ancillary.recordedThisPhaseCents`) + season cap over ancillary seam — **separate ledger from accept path** | caller-supplied `fuelCents/laborCents/wearCents/travelCents` default 0; margin via `customWorkMarginCents(rate=1, units=recordedCents)` hack (recorded − costs) | `customWorkLateLiabilityCents` from caller `daysLate`; failed adds 0 extra here (accept path adds 25%) | one posting with ledger once-key per completed order/day (`ALREADY_SETTLED`); capped/loss-making jobs still post real movement and return OK | cash ±net, custom_work credit recorded, losses liability, cost accounts | `finance.ts#record_ancillary_income` (2332–2788); `ancillary-income.ts#customWorkMarginCents`, `#customWorkCostCents`, `#ancillaryDominanceGuard` | Partial |
| `record_ancillary_income` (wage-only) | same | caller `offFarmHours × wageCentsPerHour` | same cumulative caps | n/a | n/a | repeatable each phase up to caps; owner-available gate (`OWNER_CAPABILITY_BLOCKED`) | cash | `finance.ts` wageOnly branch; `ancillary-income.ts#offFarmWageCents` | Partial (caller-set wage; capped) |

## Integrity checks

- Caller rate/units/client cannot be injected *at accept time* (published offers only) — **but** can be authored upstream via `post_custom_offer` (any positive safe-integer rate/units, self-granted licence) which then becomes "published" for both paths. Phase cap truncates each payout; season cap (per path) bounds total per path.
- Owner hours: accept derives hours unconditionally (`customJobOwnerHours`, 12h budget → `CAPACITY_EXCEEDED`). Record path checks hours only when `ownerHours` supplied OR offFarmHours>0 OR owner unavailable (finance.ts:2504–2515) — a custom call omitting `ownerHours` skips the conflict check entirely (F26-06).
- Duplicate acceptance cannot pay twice within a path (offer-id / ledger once-key). Across paths, the same work can conceivably pay twice: accept-path (no evidence) + record-path (evidence from the same completed harvest order) use independent once-keys and independent cap ledgers.
- Units are positive safe integers at posting/publishing; revenue `rate×units` rounds to whole cents via helpers requiring non-negative finite inputs.

## Verdict

**Partially functional.** Settlement is single-posting and cap-bounded per path, but completion/lateness/costs are caller-trusted, costs are absent on the accept path, and the two cap ledgers do not see each other (F26-04/05/06).
