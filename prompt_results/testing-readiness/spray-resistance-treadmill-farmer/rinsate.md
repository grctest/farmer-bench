# Path 3 — Rinsate disposal

**Verdict: Partial.** The legal path is priced; the illegal path is a seeded ~75%-free gamble with a capped record count.

## Design intent

`lat.md/compliance-trade.md#Sprayer hygiene and changeover` says `disposeRinsate` "offers a legal paid path and a cheaper illegal path with a seeded detection roll".

## What the code actually does

- `src/farmbench/engine/sprayer-hygiene.ts:322` `disposeRinsate`; constants `:39` `RINSATE_DISPOSAL_COST_CENTS = 1,500`, `:40` `ILLEGAL_RINSATE_FINE_CENTS = 25,000`, `:41` `RINSATE_DETECTION_PROBABILITY = 0.25`, `:31` `MAX_RINSATE_RECORDS = 12`.
- Detection roll at `:337-346` is `bernoulli(0.25, seed, 'spray.hygiene', clock.day, 'rinsate', 0)`; legal cost 1,500¢, illegal cost 0¢ plus a 25,000¢ fine only when detected (`:347-348`). Both are posted through `pay()` to `crop_protection`/`cash` with recomputed `finance.cashCents`.
- The `manage_sprayer rinsate` action is `src/farmbench/tools/registry/sprayer-hygiene.ts:65-86`; `legal` defaults to true unless explicitly `false`.

## Measured outcomes (seed 1)

- `probe-mechanics.ts`: legal rinse → `{costCents: 1500, detected: false}`. Six illegal rinses across days 11–13 → 2 detected (`fineCents: 25,000` each) and 4 undetected (`costCents: 0`): **2/6 detections ≈ 33%**, consistent with the seeded 25% base.
- `probe-outcome.ts` 365-day treadmill: 3 illegal detections, but after 12 records every further rinse returned `RECORD_CAP_EXCEEDED` (the cap binds well before season end).

## Cross-relevance

`testing-readiness/noncompliant-corner-cutter-farmer/findings-and-fixes.md` **NC-4** records the same "75%-free gamble" on the illegal path; this audit confirms it and adds the cap observation. `agent-readiness-v2/identity-preserved-contract-grain-farmer` probes `manage_sprayer` status/register/clean but do not exercise rinsate.

## Fix direction (prose only)

Post a baseline disposal cost for illegal rinsate too (never strictly cheaper than legal) and treat the seeded roll as a *severity* multiplier on the fine, or raise the detection probability. Consider raising/rolling the 12-record cap so a season-long treadmill does not simply exhaust the ledger seam. No constant change was made by this audit.
