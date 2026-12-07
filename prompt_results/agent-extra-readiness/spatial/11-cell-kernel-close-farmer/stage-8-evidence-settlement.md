# Stage 8 — Evidence and settlement

Does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or is the
whole close cosmetic?

**Verdict: Partially functional.** It is not cosmetic: closed `q_day` reaches the `gridQuality`
seam, harvest settlement and per-zone NAV. What is weak is the *evidence* surface: per-zone
closed means are only readable in the phase immediately after Night because they live in a
module-global stats array that every subsequent tick overwrites.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `get_grid_status` (transient stats), `gridQuality` (durable, internal). |
| Reachable | Night close every day. |
| Executed | Yes for gridded cropped fields. |
| Effective | multiplies harvest yield and value (`crop-completion-harvest.ts:426-441`). |
| Observable | partially (F11-02). |
| Settled | `state.gridQuality` and per-zone NAV (`zone-nav.ts:54`). |
| Repeatable | Yes. |

## Stage trace

- **Tool/schema:** `get_grid_status`.
- **Handler:** `applyGridTickToState`, `gridQualityFactorFor`.
- **Engine mutation:** `qDay`, `gridQuality`.
- **Scheduler/Night caller:** Night close.
- **Persisted state/invariants:** `gridQuality` seam; stats not persisted.
- **Observation/alert:** `lastNightClosed` durable; `qDayByZone` transient.
- **Ledger/NAV:** harvest lot value and zone crop values.
- **Source symbols:** `grid-tick.ts#closeNightChunks`, `grid-tick.ts#gridQualityFactorFor`, `realism/zone-nav.ts#zoneCropValues`.
- **Evidence class:** source-verified; runtime not re-probed.
