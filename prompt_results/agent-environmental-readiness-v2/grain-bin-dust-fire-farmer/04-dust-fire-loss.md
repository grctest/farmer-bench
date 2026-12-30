# 04 — Dust-fire loss

## Scope

`BIN_DUST_FIRE_LOSS_THRESHOLD`, `BIN_DUST_FIRE_LOSS_SHARE`; does a fire truly destroy or
smoke-damage grain?

## Mechanics (source-verified)

- `src/farmbench/engine/bin-entry.ts`:
  - `BIN_DUST_FIRE_LOSS_THRESHOLD = 60` (line 144) — loss starts **above** 60.
  - `BIN_DUST_FIRE_LOSS_SHARE = 0.1` (line 149) — 10% of lot value.
  - `BIN_DUST_FIRE_QUANTITY_LOSS_SHARE = 0.02` (line 151) — 2% of bushels destroyed.
  - `recordBinEntry` (line 345) applies the loss only when `allowed && dustFireRiskIndex > 60`:
    posts a `losses` debit / `inventory` credit ledger pair for
    `round(value * 0.10) + quantityLoss * unitValue`, subtracts 2% of quantity, sets
    `grade = 'smoke_damaged'`, and emits a `BIN_DUST_FIRE_LOSS` notice.
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` prices `smoke_damaged` at a 0.35
  haircut (line 45), which is the single settlement authority
  (`CANONICAL_GRADE_DISCOUNTS`).
- A second dust consequence exists at the structure level: `storageDustLoadPct`
  (`src/farmbench/engine/infrastructure-assets.ts`, line 2234) rises with moisture
  (`(moisture - 14) * 6`, capped 70) plus +15 when `wetHoldingHours > 24` plus +10 for oilseed.
  At/above `STORAGE_DUST_REFUSAL_THRESHOLD` (60) the Night tail calls
  `applyStorageExplosion` (line 2492) — a seeded draw capped at 5%/night that destroys up to
  10% of lot quantity/value, sets `smoke_damaged`, removes structure condition and posts a
  25,000c liability.
- `manage_storage action=clean_bin` (`cleanStorageStructure`, line 2425) pays 7,500c and
  credits 25 dust points for 7 days.

## Runtime probe

`probes/probe-entry-gating.seed1.ts`, `probes/probe-spoilage-mycotoxin.seed1.ts`.

- **Threshold is live.** `LOT-WET12` (risk 44.16, allowed) → no loss; `LOT-WET` at 24 wet
  hours (risk 88.32, allowed) → loss applied.
- **The high-risk entry settlement** (1,000 bu, value 500,000c):
  - `quantity: 1000 → 980` (2% destroyed)
  - `valueCents: 500000 → 440000` (10% value haircut 50,000c + 980 bu × 500c = 10,000c = 60,000c)
  - `grade: "US No. 1" → "smoke_damaged"`
  - ledger: `POST-000004`, `losses` debit 60,000c / `inventory` credit 60,000c
  - notice: `BIN_DUST_FIRE_LOSS`; `binEntries` row records `dustFireRiskIndex: 88.32`
- **Higher risk (100)** on the dust-refused bin through `bin_entry`: same 60,000c loss on the
  1,000/500,000c lot, `smoke_damaged`, and a `BIN_DUST_FIRE_LOSS` notice.
- **Seeded explosion path is reachable.** `probes/probe-spoilage-mycotoxin.seed1.ts` scanned
  `applyStorageExplosion` for days 1–365 on seed 1 with a 22%/48h high-dust lot: 7 explosions
  on days `[21, 118, 171, 210, 232, 234, 350]` (a 1.9% hit rate, consistent with the 1–5%
  nightly chance). The explosion also sets the lot's grade to `smoke_damaged`.

## Gaps for an AI agent

1. **No dedicated fire event in the public surface.** The only way an agent can incur the
   bin-entry dust/fire loss is to choose to enter a bin with risk > 60 while all confined-space
   gates pass. That is the prompt's live path (`bin_entry` and `manage_storage enter_bin`); a
   seeded Night dust-fire on a hot bin does not exist — the `applyStorageExplosion` event is a
   dust-load explosion only, and it requires a structure that has dust load ≥ 60 (which is only
   reached through a wet/stored lot).
2. **`bin_entry` applies the loss without the dust-load refusal** (see
   [03-entry-gating.md](03-entry-gating.md)). This means the "loss" can be reliably triggered
   by an agent even on a structure the storage gate would refuse.
3. **Smoke grade is permanent but not re-applied.** `grade: smoke_damaged` persists through
   `grainGradeAfterStorageDays` (not in the ladder) and `settlementGradeCapForLot` keeps it
   (0.35 > 0.15). Good — but there is no reconditioning path that clears `smoke_damaged`.
   Drying a smoke-damaged lot returns the same grade (`grainGradeAfterDrying` leaves it alone).
   That is correct but worth stating so an agent does not expect drying to repair smoke.
4. **`BIN_DUST_FIRE_LOSS_SHARE` is not applied to quantity directly**: the constant says 0.1
   "share of lot value lost", and the implementation charges 10% of value **plus** the 2%
   of bushels' book value (58,000–60,000c in the probe). The doc comment says "Share of lot
   value lost"; the effective total is 12% of value. If the published share is meant to be the
   total value loss, the extra quantity-removal value double-counts. This is a
   spec/implementation mismatch to settle (either document the 12% or charge only 10%).

## Verdict for this stage

**Live and consequential.** The threshold, share and ledger are real and apply exactly at the
documented point; the smoke grade is real and persists, and the Night dust-explosion path
fires in a fixed-seed year. The "save" is the missing dust-load gate on `bin_entry`, not the
loss mechanics.

