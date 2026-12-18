# Stage 5 — Settlement

**Stage verdict: Fully functional (settlement mechanics); the *Repeatable and economical* gate fails — see `SEC-ECON-INFEASIBLE`.**

Gate: *Settled and durable* — the theft loss debits the correct account once, NAV reflects it, and postings survive the tick and year boundary.

## What the design says

`lat.md/finance-night#Transfers and compliance`: `theftNight` prices high/medium/low events at 25,000/10,000/2,500c times the deterrence factor; cash covers what it can and `postUncoveredObligation` books the remainder once per year. `lat.md/scoring#NAV and outcomes` and `lat.md/enterprise-economics#Ancillary income` define NAV and non-crop losses.

## Complete trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | No settlement tool: theft is Night-only. `get_security_status` and `get_nav_breakdown` are the reads. | `src/farmbench/tools/registry/farm-security.ts`, `lat.md/tool-catalog.md#Observation and memory` | source-verified |
| Handler | `theftNight(state, ctx)` iterates `next.events`, fires only when `event.eventId === 'theft' && event.startTick === clock.ticks`. | `src/farmbench/engine/finance/transfers-night.ts#theftNight:189-193` | source-verified |
| Mutation | `lossBySeverity` from `event.severity` (high 25,000 / medium 10,000 / low 2,500c); `rawLossCents = round(lossBySeverity * theftDeterrenceFactor(next))`; `lossCents = min(max(0, cash), rawLossCents)`; posts once per event per year. | `src/farmbench/engine/finance/transfers-night.ts#theftNight:204-217` | source-verified |
| Night caller | Composer calls `theftNight` in fixed order (after `patronageNight`, before `grantReceiptsNight`); order is hash order. | `src/farmbench/engine/finance-system.ts:169-174`, `lat.md/finance-night#Transfers and compliance` | source-verified |
| Ledger effect | Debit `losses`, credit `cash` for `lossCents`; `finance.cashCents` reset to account balance. Uncovered remainder debits `losses` / credits `accounts_payable` via `postUncoveredObligation`, once per year. | `src/farmbench/engine/finance/transfers-night.ts#theftNight:218-254`, `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` | source-verified |
| Once-only key | `settlement:theft:<event.id>:<yearIndex>` plus uncovered key `settlement:uncovered:theft:<event.id>:<yearIndex>`; `hasLedgerOnceKey` short-circuits replay across ticks and year boundary. | `src/farmbench/engine/finance/transfers-night.ts#theftNight:193-203`, `src/farmbench/engine/ledger.ts#hasLedgerOnceKey` | source-verified |
| NAV effect | `computeNav` reads `cash: state.finance.cashCents` as an asset; `losses` is a P&L account with no asset bucket, so the loss reduces NAV through lower cash and, when uncovered, higher `obligations` (a liability). Control cost debits `repairs`/credits `cash`, reducing NAV once. | `src/farmbench/engine/scoring.ts#collectRawSums:838-839`, `#computeNav`, `lat.md/scoring#NAV and outcomes` | source-verified |
| Observation | `get_security_status` publishes the factor used; `get_nav_breakdown`/`get_balance_sheet_statement` expose cash and loss postings; Night notices carry the settlement. | `src/farmbench/engine/farm-security.ts#securityStatusView`, `lat.md/tool-catalog.md#Finance and credit` | source-verified |
| Event source | `theft` event catalog: `annual_probability 0.05`, `severity 'low'`, `duration_ticks 1`; triggered once at a seeded `theftDay` on a Night tick; `severity` flows from catalog to `EventState`. | `src/farmbench/catalog/data/events/events.json:68-75`, `src/farmbench/engine/events.ts:784-801,849` | committed-artifact + source-verified |
| Invariants | Ledger balance, cash = ledger cash, safe-integer money, `assertSecurityState`; hub runs on Night close and persisted reads. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `lat.md/invariants#Invariant hub` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Loss debits `losses`, credits `cash` once | `theftNight` posting + once keys | source-verified | Pass |
| Uncovered loss still carried as a payable | `postUncoveredObligation` once per year | source-verified | Pass |
| NAV reflects the loss | `collectRawSums` cash + obligations buckets | source-verified | Pass |
| Survives tick/year boundary | year-scoped ledger once keys, persisted ledger | source-verified | Pass |
| Alarm has a loss path | None in source | source-verified | **Gap** — `SEC-ALARM-NO-LOSS-PATH` |
| Control cost is economical against avoided theft | Impossible on published event parameters | source-verified arithmetic | **Defect** — `SEC-ECON-INFEASIBLE` |
| Published theft-reference catalog value is consumed | `event_theft_exposure_cents` = 80,000c has no code consumer | source-verified (grep) | **Gap** — `SEC-THEFT-EXPOSURE-CATALOG-DEAD` |

## Economic arithmetic (source-verified; not runtime-probed)

- Seeded theft event: probability `0.05`/year, severity `low` → base loss **2,500c**. Expected gross loss = `0.05 × 2,500 = 125c/year`. With the stress difficulty multiplier (`shockFrequencyMultiplierFor` up to 2.5, and `events.ts` caps probability at 1) expected gross loss ≤ **312.5c/year**.
- Cheapest control (lock) = **45,000c**, coverage 0.12 → saves at most `2,500 × 0.12 = 300c` per theft event, i.e. **15c/year** expected. Break-even ≈ 3,000 crop years.
- Best single control (alarm, 0.28) saves 700c/event → 35c/year expected against a 260,000c price.
- Camera (`security_camera`) = **400,000c** capital + **30,000c/year** maintenance; with `CAMERA_LOSS_SHARE = 0.25` it reduces a low-severity theft from 2,500c to 625c, i.e. 1,875c/event → **93.75c/year** expected. Never repays capital or maintenance.
- Even if severity were `high` (25,000c), expected gross loss is 1,250c/year — still far below any control price.
- The realism catalog row `event_theft_exposure_cents = 80,000c` is not referenced by `src/` (grep confirms no consumer), so the published "reference theft exposure" is inert; wiring it would change the economics but is not current behaviour.

No fixed-seed 365-day run was executed. The impossibility above follows from published constants alone and does not assert that any dispatcher path succeeds.

Back to the [index](README.md).
