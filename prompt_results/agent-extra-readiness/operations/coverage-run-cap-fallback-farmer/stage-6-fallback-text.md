# Stage 6 - Fallback text

## The constant

`WORK_ORDER_MASK_FALLBACK_NOTE = '[work-orders] mask cap exceeded; falling back to permille bands'` (`src/farmbench/engine/scheduler/work-orders.ts:899-901`).

## Is it resolution-independent?

Yes: the constant names no `cellM`, no columns and no cell counts. It is emitted identically for the run cap (`:1281`) and the cell cap (`:1296`) and for the mask/acres disagreement (`:1273-1277`).

## Does it state the permille?

No. It says "falling back to permille bands" but never prints the resulting bands or their maximum. The actual value is derivable from `zoneProgress` via `permilleBandsForProgress` (`:1121-1133`: one band per zone, `c1 = round(zoneProgress)`), and `progressPct` remains acres-exact on the order. An agent reading only the notice cannot tell which cap fired nor what the permille encoding is.

## Determinism

The note is deterministic for a given order state (order id + reason are the only variables), and the permille bands are a pure function of `zoneProgress`, so repeated advances at the same progress produce identical runs.

## Fix (F3)

Change the note to include the cap kind and the resulting encoding, e.g. `mask cap exceeded (runs 640 > 512); permille bands max 87` - keeping the existing constant as a prefix so current matchers keep working.
