# 06 — Losses

Goal: trace theft event generation → `theftNight` → severity loss × deterrence → cash cap → single ledger posting → observable notice, without corrupting invariants.

**Post-remediation status (2026-12-31): Functional.** Theft loss now derives from `THEFT_EXPOSURE_CENTS` via `eventLossCents` (magnitude + compound factor) and is site-scoped; the engine raises an alarm at the theft site (FS-1/FS-2/FS-4/FS-8).

**Original stage verdict (pre-remediation, 2026-12-29): Functional mechanically (source-verified); the loss magnitude was far below the control cost (FS-2).**

## Event generation (events system)

- Catalogue row: `src/farmbench/catalog/data/events/events.json` → `{ id: 'theft', annual_probability: 0.05, duration_ticks: 1, severity: 'low', affected_systems: ['finance'] }`.
- `src/farmbench/engine/events.ts:784-802`: for `definition.id === 'theft'`, `triggeredNow = annualProbability > 0 && clock.phase === 'night' && clock.day === theftDay`, where `theftDay = 1 + floor(uniform(seed,'events',yearIndex,'theft-day',0)*365)`.
- **Consequence:** theft triggers **exactly once per year** for any seed (the 0.05 probability is only tested as `> 0`); the event is built with `severity: 'low'` (line ~849).
- Events system runs before finance in `createStandardSystems` (`engine/systems.ts`), so `theftNight` sees the event in the same tick.

## Settlement (finance Night)

`src/farmbench/engine/finance/transfers-night.ts#theftNight` (line 198), called from `createFinanceSystem` (`finance-system.ts:171`) in the Night composer after patronage and before grants.

| Step | Code |
|---|---|
| Find trigger | `event.eventId === 'theft' && event.startTick === clock.ticks` |
| Idempotency keys | `settlement:theft:<eventId>:<year>` and `uncoveredObligationOnceKey('theft:<eventId>', year)` — skips if either exists |
| Base loss | `severity === 'high' ? 25000 : severity === 'medium' ? 10000 : 2500` → **low ⇒ 2,500c** |
| Deterrence | `rawLoss = round(lossBySeverity * theftDeterrenceFactor(next))` — **called without `siteId`** |
| Cash cap | `loss = min(max(0, cashCents), rawLoss)` |
| Paid posting | `losses` debit / `cash` credit via `postOnceKeyedLedgerEntry` (`onceKey`) |
| Uncovered | `uncovered = rawLoss - loss` → `postUncoveredObligation` → `losses` debit / `accounts_payable` credit, once per year |
| Notice | `NOTICE-THEFT-<eventId>-<year>` with base, factor, raw, cash cap, paid and accrued figures |

- **Single posting:** the once-keys prevent replay; `thin` and `cash` are re-synced from `accountBalanceCents`.
- **NAV:** cash drops by the paid amount; the uncovered remainder is booked to `accounts_payable`, which `outstandingObligationsCents` (`scoring.ts:1668`) includes in NAV obligations. Prior F3 is **not reproduced** (source-verified).
- **Observability:** `THEFT_LOSS` notice (persisted in `state.notices`) carries the factor and split; `get_notices` can read it.
- **Invariants:** `theftNight` only writes ledger/finance/notices; `assertStateInvariants` (finance/ledger/security checks) does not depend on event presence and remains satisfiable. No scheduled item is mutated.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | n/a (Night) | triggered by events system, settled by finance system |
| Reachable | pass | event fires on the seeded day at Night for any seed with the events catalog |
| Executed | pass | `theftNight` runs in the Night composer (`finance-system.ts:171`) |
| Effective | partial | deterrence and cash cap applied; **magnitude is 2,500c** (see FS-2); `compoundFactor` unused (FS-8) |
| Observable | pass | `THEFT_LOSS` notice with factor breakdown |
| Settled/durable | pass | single once-keyed posting; cash cap + payable remainder; NAV counts payable |
| Repeatable | pass | once-keys prevent double posting across replays |
| Economical | **fail** | max loss avoided 2,375c/yr vs ≥45,000c control cost (FS-2) |

## Defects

- **FS-2 (High):** loss magnitude is two orders of magnitude below control prices.
- **FS-8 (Low):** the published realism exposure `event_theft_exposure_cents` (80,000c) and the `EVENT_MAGNITUDES.theft` band (0.25–0.75) have no consumer in the theft path, and `compoundFactor` attached to the event is ignored by `theftNight`.

Evidence class: **source-verified**.
