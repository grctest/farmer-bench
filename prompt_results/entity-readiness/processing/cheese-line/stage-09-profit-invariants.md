# Stage 9 - Profit, invariants and repeatability

The line and its stock are NAV-bearing, persist across ticks and the year boundary, and settle once per event. The economics are positive but modest, and depend strongly on which sale outlet is used; nothing here was runtime-probed.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Capital | 9,000,000 ¢ | `value-added-processing.ts:58` | source-verified |
| NAV includes the line once | structures sum | `scoring.ts:584-590` | source-verified |
| NAV includes finished stock | inventory `valueCents` | `scoring.ts:565-569` | source-verified |
| NAV includes liabilities | debt and obligations | `scoring.ts:618-640` | source-verified |
| Persistence | `extendedSystems` serialized as opaque record; inventory/structures serialized | `src/farmbench/persistence/persisted-json.ts:128-150` | source-verified |
| Year-boundary durability | expiry uses ordinal `yearIndex*365+day` | `value-added-processing.md` stage 4; `value-added-processing.ts:931-938` | source-verified |
| Post once | spoilage write-down guarded by `!spoiled`; disposal keyed `postOnceKeyedLedgerEntry` | `value-added-processing.ts:933-940`, `:1043-1050` | source-verified |
| Repeat season | batch high-water `batchSequence` retained when sold batches are pruned | `value-added-processing.ts:475-477`, `:780-784` | source-verified |

## Profit arithmetic (source-derived, not runtime-probed)

Per kg raw milk consumed, r = raw milk ¢/kg (illustrative r = 92.6 from the 42 ¢/lb catalog quote):

| Item | Formula | Value |
|---|---|---|
| labour | 18 × 25/60 | 7.5 |
| energy | 420 | 420 |
| total cost | labour + energy | 427.5 |
| output kg | 1 × 0.11 | 0.11 |
| book value per output kg | (427.5 + r)/0.11 | ~4,728 |
| sell_product price | register | 8,500 |
| sell_direct price | min(book, register) | ~4,728 |

At full capacity (120 kg/day input, 13.2 kg output):
- `sell_product` gross ~112,200 ¢/day, cash cost ~62,412 ¢/day, margin ~49,788 ¢/day, simple payback ~181 days on capital.
- `sell_direct` gross ~62,412 ¢/day (recovers raw value + cost), margin over cash ~11,112 ¢/day, simple payback ~810 days.

These are one-seed, arithmetic-only figures with an assumed raw value; the brief forbids treating them as entity profitability. The direction (sell_product >> sell_direct) is robust to r because direct is capped at book value while product pays the register.

## Invariants

`assertValueAddedState` validates caps, line-kind validity, batch produced-day range and shelf life, but does not check batch-id uniqueness, `batchSequence` monotonicity against batches, output-lot existence, or that a spoiled batch's lot value equals the haircut (`invariants-extra.ts:846-880`). See F-CHEESE-07 (Low).

## Second season

Because `batchSequence` and `lines` persist and `ALREADY_INSTALLED` blocks a rebuild, a second season reuses the installed line and keeps minting unique batch ids.

## Stage verdict

Partially functional: technical durability is strong; economics are outlet-dependent and unprobed.
