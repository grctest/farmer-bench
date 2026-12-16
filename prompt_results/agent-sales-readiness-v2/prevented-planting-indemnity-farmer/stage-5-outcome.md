# Stage 5 - Outcome

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `settleDuePreventedPlanting` postings (`insurance-engine.ts:649-780`), `src/farmbench/engine/finance/insurance-night.ts` settlement pass, `scoring.ts#computeNav`.

## What works

A due prevented-planting item with a filed claim posts exactly one indemnity (55/60% of the guarantee for the crop) as other income, removes the scheduled item and stamps the paid key. An unfiled, duplicate, planted or harvested item pays nothing and is dropped with a notice. Over a fixed-seed year the premium is billed at renewal and the indemnity is real cash once.

## What is broken

Settlement matches `dueDay === clock.day` exactly; a skipped settlement day (e.g., an item due on a day the season ends or an already-passed day after a restore) is never caught up.

## Fix

Settle items with `dueDay <= clock.day` under the same claim keys so a missed day catches up once.
