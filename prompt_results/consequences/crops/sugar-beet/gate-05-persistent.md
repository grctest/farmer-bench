# Gate 5 — Persistent

Run identity: seed 1, standard, 730-day horizon for year-boundary claims. Runtime not re-probed.

| State | Survives | Evidence |
|---|---|---|
| Rotation history | Persisted field history; 3-year interval | `crop-quality.ts:1645` |
| Plow obligation | Marker in field history, resumed by scheduler | `field-history.ts:788`, `scheduler/carry-over.ts#plowObligationResumeDecision` |
| Clamp state | `storedYearIndex`/`storedDay` drive elapsed across year boundary | `crop-quality.ts:394` |
| Sample lot grade | Lot grade persisted; regrade only by Night decay | `crop-quality.ts:1567` |
| Receivables | Ledger posting | `engine/ledger.ts#postLedgerEntry` |

**Gap (Medium):** a stand left unharvested across the year boundary is recorded
as a planting row with no yield, but because `sugar_beet` is not in
`UNHARVESTED_HISTORY_MARKERS`, `hasUnharvestedHistoryMarker` returns false and no
carryover fitness penalty applies (`field-history.ts:711`). Contrast pumpkin/dry
bean (`:696`). **Verdict: partially pass.**
