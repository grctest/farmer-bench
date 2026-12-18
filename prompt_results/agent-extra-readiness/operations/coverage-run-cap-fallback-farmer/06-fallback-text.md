# Stage 6 — Fallback text

**Question:** does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically,
independent of resolution?

**Verdict: no.** The note is a static string with one label for four causes, carries no numeric
permille, and the "permille" bands are actually percent-scaled. This finding is unchanged from
the prior audit (its F1), now with a second naming defect.

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` (:909–910) is
  the stable string `[work-orders] mask cap exceeded; falling back to permille bands`.
  `#noteMaskFallback` (:917–923) emits `${NOTE}: ${orderId} (${reason})` through the caller's
  `onNote` sink, so the parenthesized reason *does* distinguish run cap, cell cap, unsupported
  resolution and mask/acres disagreement in the notice message.
- `src/farmbench/engine/scheduler/work-orders.ts#permilleBandsForProgress` (:1127–1139) is
  deterministic and resolution-free: one row per zone with `c1 = Math.round(zoneProgress[zone.id])`
  in `0..100`, filtered to `c1 > 0`. `progressPct` and `doneAcres` remain acres-exact on both
  paths (:1307, :1334–1344). The persisted `doneRuns` are therefore a deterministic fallback
  payload even though the note does not print them.
- The order/status view (`workOrderCoverageNote`, :1426–1452) exposes `reason` and `capValue`, so
  an agent reading a *non-terminal* order can distinguish run-cap from cell-cap without parsing
  the notice text.

## Gaps

1. **F3 [Medium] — one note for four causes, one of them not a cap.** The same "mask cap exceeded"
   prefix is emitted for:
   - run cap (`'<n> runs over cap'`, :1283–1284, unreachable per Stage 4),
   - cell cap (`'<n> cells over cap'`, :1301–1302),
   - unsupported resolution (`'unsupported cellM <m>'`, :1298–1299),
   - and a **non-cap** mask/acres disagreement (`'mask X acres disagrees with Y worked acres'`,
     :1272–1281), where `maskDetail` may remain `'full'` — the note claims a cap that did not
     happen and the mask is still accepted.
   An agent cannot tell a cap fallback from a resolution warning or a quantization warning using
   the note string alone.
2. **F7 [Low] — "permille" is a misnomer and no value is stated.** The bands use `0..100`
   (`COVERAGE_GRID_COLS = 100`, :1332; `c1 = round(pct)`), i.e. percent, not per-mille `0..1000`.
   The note says "permille" but never states a numeric permille band; "state the permille
   deterministically" is only satisfied by reading `coverage.doneRuns` from the raw order.
3. **F4 [Medium] — the note disappears from the primary status view after completion.**
   `src/farmbench/engine/observe-views.ts#TERMINAL_WORK_ORDER_STATUSES` (:35–39) includes
   `complete`, and `buildObservation` filters those orders out (:4820–4822), so the
   `coverageNote`/reason is absent from `get_observation` once an order completes. The agent can
   still read `get_work_orders` (raw `state.workOrders`, `registry/observe.ts:450–469`) and
   `get_notices`, but the main status view no longer shows *why* the map degraded.

## Fix

- Introduce distinct constants: `MASK_FALLBACK_RUN_CAP`, `MASK_FALLBACK_CELL_CAP`,
  `MASK_FALLBACK_UNSUPPORTED_RESOLUTION`, and a separate `MASK_ACRES_DISAGREEMENT` warning that
  does not claim a cap; keep the stable `WORK_ORDER_MASK_FALLBACK_NOTE` as an alias for
  compatibility if needed.
- Include the deterministic fallback payload in the note (per-zone bands) and rename the scale
  to "percent bands" or actually rescale to `0..1000`, updating `lat.md/scheduler.md`.
- For F4, add a bounded terminal-order coverage receipt to `buildObservation` (or retain a
  `lastCoverageNote` on the completion notice) so the fallback cause survives in the status view.

**Evidence:** source-verified (`work-orders.ts:909–923,1127–1139,1272–1306,1332,1426–1452`;
`observe-views.ts:35–39,4820–4822`; `registry/observe.ts:450–469`).
