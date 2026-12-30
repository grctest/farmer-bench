# Stage 5 — Profit

## Scope

Does the sample dockage reach cash once, and does a cool dry bin show a real
counterfactual advantage?

## What the design docs promise

- `lat.md/marketing-channels.md#Elevator and freight` — `buildSettlementTicket`
  prices the load and posts one settlement; `spotQuoteForLot` is the single quote
  chain.
- `lat.md/crop-operations.md#Hauling and storage` — one persisted lot quality and
  one grade; `gradeDiscountFromPriceCents` prices the sample grade.
- `lat.md/scoring.md#NAV and outcomes` — held inventory is marked to the outlet quote
  and a sample lot is worth less than a clean one.

## What the code does (source-verified)

- `src/farmbench/engine/elevator.ts#buildSettlementTicket` builds
  `gross − grade_discount − moisture_shrink − drying − … = net`; the only live deposit
  of sample dockage is `gradeDiscountCents` (15% at `GRADE_DISCOUNTS.sample`).
- `src/farmbench/engine/elevator.ts:850,913` declares/prints a `mycotoxin_dockage`
  line from `mycotoxinDockageCents`, but no caller passes it — the line is dead.
- `src/farmbench/engine/scoring.ts#computeNav` values grain inventory through the
  outlet quote, so a sample lot marks lower.
- Wet-holding dynamics: `advanceWetHoldingClocks` (storage-logistics.ts:959) adds
  `elapsedHours` each Night; `createMarketSystem` runs it after the nightly close.

## Runtime evidence (runtime-probed)

`probes/probe-profit.seed1.out` (seed 1, 100 bu winter wheat at the elevator):

| Policy | Grade | Price/bu | Ticket | Cash delta |
|---|---|---|---|---|
| Warm wet (16%, 30 °C, 60 h) | `sample` | 510 | gross 60,000 − `grade_discount` 9,000 = 51,000 | **51,000** |
| Cool dry (12%, 15 °C, 0 h) | `US No. 1` | 600 | gross 60,000 | **60,000** |

- **Once:** the warm-wet settlement posts exactly one `grade_discount` line
  (−9,000c) and one ledger posting (`cash` +51,000 / `crop_sales` −51,000); the cash
  delta equals `netRevenueCents`. No `mycotoxin_dockage` line is present.
- **Counterfactual advantage:** the cool dry bin is worth **+9,000c** over the same lot
  held warm and wet (15% sample haircut). The advantage is real and reaches cash.
- **Night accumulation:** across four Night passes the wet clock climbed
  69 → 78 → 87 → 96 h and the composed index climbed 61 → 69 → 77 → 85, so holding the
  wet lot really deteriorates.
- **Remedy unreachable (blocking):** every public way to move the lot to the cool dry
  state fails with `VALIDATION_ERROR / INVARIANT_VIOLATION — Canonical JSON does not
  allow values of type undefined`:
  - `manage_storage action=dry` (16% → 13.5%, day 300),
  - `manage_storage action=dry_batch` (16% → 13.5%, day 300),
  - `manage_storage action=aerate` (24 h on dry air, day 143; equilibrium 10.4%).
  The lot's moisture stays 16% and its wet clock stays at 60 h after each attempt.
  The cause is `drying.ts#clearWetClockIfDry` writing explicit `undefined` fields
  (`wetHoldingHours: undefined`, `wetHoldingLimitHours: undefined`), which canonical
  JSON rejects.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **dockage reaches cash exactly once and the cool-dry advantage is real,
  but the drying/aeration remediation for a wet-clock lot crashes** (F-02, F-07)
