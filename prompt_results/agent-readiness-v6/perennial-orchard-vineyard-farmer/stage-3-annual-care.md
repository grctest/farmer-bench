# Stage 3 — Annual care

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`prune_perennial_block` and `thin_perennial_fruit`; wrap-around windows, once-per-year gates, cash costs, crop-load bounds, missed-window alerts and retry without duplicate charges.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | care tools registered once. | source-verified |
| Reachable | Block presence and open care window. | source-verified |
| Executed | `pruneBlock`/`thinFruit` mutate care stamps and quality. | source-verified |
| Effective | Quality factors and crop-load bounds reach live block state. | source-verified |
| Observable/recoverable | `perennialBlockAlerts` computes next-open-year and overdue care. | source-verified |
| Settled/durable | Care costs post once per year. | source-verified |
| Repeatable/economical | Once-per-year gate rejects duplicate; retry outside window non-destructive. | source-verified |

## Complete trace

- **Public tool / action and schema:** `prune_perennial_block`, `thin_perennial_fruit`.
- **Registration and availability predicate:** `perennialBlockToolEntries`; block and window.
- **Handler:** `pruneBlock`, `thinFruit` write annual care stamps and quality factor.
- **Engine mutation:** Quality/crop-load state persists.
- **Scheduler / Night caller:** Care windows Night-derived; no work-order required.
- **Persisted state and invariants:** `PerennialBlockState` bounds care records.
- **Observation / alert:** `perennialBlockAlerts` publishes overdue care and next-open-year.
- **Ledger / NAV / settlement:** Care cost posts once per year.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#pruneBlock / #thinFruit / #perennialBlockAlerts; src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries.

## Positive path

Prune and thin inside the window; assert quality factor applied and one charge each.

## Negative / guard path

Repeat care in the same year; assert once-per-year rejection with unchanged ledger.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
