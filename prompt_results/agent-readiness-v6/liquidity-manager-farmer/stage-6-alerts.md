# Stage 6 — Alerts

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `observe.ts#buildObservation`; `observe-alerts.ts`; finance notices | live | source-verified |
| Reachable | state-derived payable/deadline warnings | source-verified |
| Executed | observation truncation preserves severity | source-verified |
| Effective | credit denials/overdistress warnings name next tool | source-verified |
| Observable | `get_upcoming_obligations`, `get_profit_levers` | visible | source-verified |
| Settled | rejection paths preserve state | source-verified |
| Repeatable | next tick re-emits | source-verified |

## Complete trace

Payable/deadline alerts, finance notices, credit denials and overdraft warnings are emitted with enabling tools; rejection is non-destructive and highest-severity cash warnings survive truncation. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
