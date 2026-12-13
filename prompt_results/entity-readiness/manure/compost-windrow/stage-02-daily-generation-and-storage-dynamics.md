# Stage 2 - Daily generation and storage dynamics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the daily generation authority and the live Night advance maintain the windrow's host facility and age/cure the windrow across tick and year?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Generation | `dailyManureKg` from calibrated per-head baselines (`src/farmbench/engine/manure-storage.ts:527-535`). |
| Night caller | `advanceManureStorageNight` from `src/farmbench/engine/finance-system.ts:198`. |
| Host fill | Herd-pool delta fill, capacity split, overflow fine and clamp (`manure-storage.ts:565-624`); the windrow's feedstock came from that facility (`:897-906`). |
| Windrow aging | Age = absolute days since build; cured when `turnCount >= 3 && age >= 60` on Night (`:625-676`); temperature is a seeded draw. |
| Cure labour | On the first curing Night, accumulated turn + cure hours are paid to `labor` (`:652-667`). |
| Persisted state | Facilities, windrows, hauls, mass ledger, overflow marks (`:164-178`, `:677-698`). |
| Invariants | Mass conservation; windrow feedstock reconciled against `windrowFeedKg` (`state/manure-invariants.ts:351-360`). |
| Year boundary | No reset; windrows age by absolute day across years. |
| Observation | Status windrows, `manure:cured`/`turn_due` alerts. |
| Exact symbols | `advanceManureStorageNight`, `dailyManureKg`, `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`. |

## Trace

1. Night fills the host facility from the herd pool exactly as for any storage kind.
2. The same Night pass ages each uncured windrow, draws a seeded temperature and, once thresholds are met, marks it cured and posts the labour.
3. The mass ledger accounts feedstock as an outflow and the invariant proves the windrow feedstock sum.

## What holds

- One generation authority; durable state; seeded cure; mass reconciled.

## Gaps

- Overflow pricing/liability on the host facility (MNP-CMP-03).
- Cure labour posts without a cash check (MNP-CMP-04).

## Finding links

MNP-CMP-03 (Low), MNP-CMP-04 (Low).
