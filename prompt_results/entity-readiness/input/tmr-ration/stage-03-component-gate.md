# Stage 3 — Component gate (`tmr-ration`)

`evaluateRation` reads `TMR_COMPONENTS` and `SPECIES_RATIONS` from persisted lot components, but an incomplete mix is booked with a 0.75/0.5 output haircut rather than refused, and a bare `tmr-ration` label with no persisted mix is treated as complete.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Component authority | `TMR_COMPONENTS` = hay, silage, cattle-grain, mineral-mix (livestock-ration.ts:97-102) | source-verified | present |
| Live evaluation | `evaluateRation` (livestock-ration.ts:194-270) called from registry-livestock.ts:501 with persisted `rationComponents` (:469-475) | source-verified | present |
| Missing disclosure | `missingComponents` returned to caller (registry-livestock.ts:777) | source-verified | present |
| Hard refusal | none; completeness haircut only | source-verified | gap (F-01) |
| Label-only bypass | `effective.has('tmr-ration')` returns complete (livestock-ration.ts:246-253) | source-verified | gap (F-02) |

## Complete trace

- **Public tool/action:** feeding a dairy herd from a `tmr-ration` lot or a farm-mixed lot via `mix_tmr`.
- **Registration/availability:** shared registry chain; components validated against buyable feed SKUs (registry-livestock.ts:476-499).
- **Handler:** `persistedMix = lot.components` for a TMR lot; `rationComponents = persistedMix ?? components`; `evaluateRation` scores it.
- **Engine mutation:** `feedLot.components` persisted from `rationComponents` (:738); `rationOutputDebitPct` from mixer calibration (:739-742).
- **Scheduler/Night caller:** `livestock-husbandry.ts:290-313` consumes completeness to scale gain/yield and health.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** `rationComplete`, `rationCompleteness`, `missingComponents` in tool data.
- **Ledger/NAV:** priced haircut, no extra posting.

## Related findings

F-01 (incomplete ration not refused), F-02 (label-only TMR complete).

## Resolved / now-fixed

The persisted wagon-mix component list is confirmed authoritative when present; no caller-declared nutrition value is consumed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `dairy-operations.ts`, `livestock-growth.ts`, `livestock-nutrition.ts`, `livestock-ration.ts`, `livestock-tick.ts`. Open finding(s) carried here: `F-01`, `F-02`. No runtime provider or full suite was run.
