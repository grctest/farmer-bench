# README — Paused-TTL-overdue-bump farmer (bounded TTL cancel + nightly bump)

## Lens
Paused orders cancel at a bounded TTL while overdue orders get only a bounded nightly priority bump.

## Persona
AI agent pausing orders through breakdowns/operator gaps, counting nights to the TTL, letting work go overdue, watching the nightly bump, then repairing machines and reactivating work to test bounded resume. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — paused/overdue status and counters
- `02-pause-creation.md` — breakdown/operator gap creates paused order
- `03-ttl-boundary.md` — `AUTO_CANCEL_PAUSED_DAYS` enforced
- `04-overdue-bump.md` — `OVERDUE_BUMP_CAP` bounds nightly bump
- `05-overdue-cancel.md` — `OVERDUE_AUTO_CANCEL_DAYS` enforced
- `06-resume-decision.md` — `autoResumeDecision` vs generic cancel
- `07-resume-probe.md` — repair + reactivate within TTL
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
TTL (21d, `>=`), overdue bump (cap 7) and overdue horizon (21d, `>`) are enforced in the Night pass. **Now fixed:** `carry-over.ts#isPastAutoCancelThreshold:39-41` now exists and is used by `autoResumeDecision:519` and automation stale cleanup; the stale "no single comparator helper" claim is resolved. The decisive gap remains: Night TTL and overdue cancels call `cancelWorkOrder` directly at `scheduler/index.ts:1905` and `:1962` **before** the decision plan at `:2004`, skipping `autoResumeDecision` and sunk-cost booking; generic `reorder_work_order` can still jump priority unbounded.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run with a live-caller chain.
- **runtime-probed** = a `--seed 1` probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed docs/constants read this run.
