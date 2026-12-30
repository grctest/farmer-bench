# Stage 11 — Failure modes and recovery

## Scope

Enumerate: non-empty field, insufficient cash, out-of-window prune/thin,
repeated work in one year, a `NOT_BEARING` harvest, a low grade, a
lien-blocked sale, and a stale structure after removal. Verify each rejection is
specific, non-destructive and recoverable, and that no failed action mints a
lot or cash.

## Design intent (docs)

`lat.md/error-model.md`: dispatcher validation precedes handler execution;
refusals carry specific codes. `lat.md/invariants.md` L23: block boundary
validation.

## Failure matrix

| Scenario | Rejection point / code | State effect | Recovery | Source |
|---|---|---|---|---|
| Non-empty field (`cropStand`, enterprise, energy, pond, existing block, harvested/removed this year) | `FIELD_OCCUPIED` / `PRECONDITION_FAILED` | none (returns input state) | wait next year or choose empty field | `perennial-blocks.ts` L413–434 |
| Insufficient cash | `INSUFFICIENT_FUNDS` | none | earn cash / cheaper training system | L436–438 (also prune L529–531, thin L587–589) |
| Prune out of window 350–70 | `PRECONDITION_FAILED` (+ window data) | none | wait for window | L518–520, registry L283–292 |
| Prune repeated in a season | `PRECONDITION_FAILED` | none | next season | L520–526 |
| Thin out of window 100–160 | `PRECONDITION_FAILED` (+ window data) | none | wait for window | L581–583 |
| Thin repeated in a year | `PRECONDITION_FAILED` | none | next crop year | L584–586 |
| Thin invalid load (<0, >100, non-finite) | `VALIDATION_ERROR` | none | pass finite 0–100 | L578–580 |
| `NOT_BEARING` harvest (age < 4 or same day) | `NOT_BEARING` | none; no lot, no year mark | wait or remove the block | L978–986 |
| Harvest already done this year | `ALREADY_HARVESTED` (or `PRECONDITION_FAILED` for duplicate lot) | none | next year | L975–996, registry L438 |
| Low grade (`sample`) | harvest succeeds with grade `sample`; `sell_perennial_fruit` returns `QUALITY_REFUSED` | lot exists; no cash | paid disposal (`disposePerennialFruitLot`, 2,500¢) | L1022–1034, L1161–1166, L1256–1322 |
| Lien-blocked sale/removal | `SALE_REQUIRES_LIEN_RELEASE` | none | `pay_off_lien` / `release_lien` | L1167–1171, L1357–1367, `lender.ts` L912–939 |
| Stale structure after removal | `UNKNOWN_STRUCTURE` (no ledger throw) | none | remove is idempotent-safe; re-establish guarded | L1346–1355 |
| Remove block with no block | `NO_PERENNIAL_BLOCK` | none | n/a | L1330–1334 |
| Re-establish in removal year | `PRECONDITION_FAILED` | none | next year | L419–424 |
| Harvest a field with a block violating invariant bounds | `assertCropAnimalCareState` throws (only on corrupt state) | n/a | fix state/never produced by handlers | `invariants-extra.ts` L582–598 |

## Non-minting checks

- Every rejection returns before `postLedgerEntry`, `inventory` concat or
  `structures` mutation in the engine paths listed.
- `removeBlock` with missing structure returns `UNKNOWN_STRUCTURE` rather than
  posting a zero-cent ledger entry (L1349–1355) — a deliberate harness-throw
  guard.
- Refused fruit lots cannot be donated/processed/sold for cash; the only exit
  is the flat paid disposal.
- Schema parity gaps: `sell_perennial_fruit` without `lotId` yields
  `NO_SUCH_LOT` (not `VALIDATION_ERROR`); `record_block_yield` without
  `yieldScore` yields `PRECONDITION_FAILED` (FY-APP-03).
- Intercrop co-occupancy: a non-empty field with only an active intercrop can
  still be established to a block; `plant_intercrop` does not check a block
  (FY-APP-02).

## Outcome

**Functional (one Low precondition gap, one Low schema gap)**. No rejection
mints cash or a lot, and all are recoverable with an identifiable enabling
action.

Evidence class: `source-verified`. Runtime: not re-probed.

