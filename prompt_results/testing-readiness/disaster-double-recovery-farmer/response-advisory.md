# Response is advisory

**Verdict: partially guarded.** The response score mints no cash, but it is computed from a hardcoded severity and can be maxed for any incident.

## Intent

Prompt §3.5 requires a response score not to mint cash or silently erase unmitigated loss; `lat.md/scoring.md#Failure attribution` grades response quality separately from indemnities.

## Reality (source-verified)

- `src/farmbench/engine/events.ts#scoreEventResponse:805-810` — base is 1 for `severity:'high'`, 0.6 medium, 0.3 low; `mitigated` keeps base, `monitored` gives `base*0.6`.
- `src/farmbench/tools/registry/emergency-response.ts` — re-read this pass: `respond_to_incident` still calls `scoreEventResponse` with a literal `{severity:'high', stage: contained ? 'resolved' : 'active'}` and `contained ? 'mitigated' : 'monitored'`. The actual incident's severity/stage is never read.
- The returned `responseScore` is pure result data — no ledger entry, receipt or NAV bucket is written from it in the traced handler; `createEventSystem` applies loss to the ledger independently.

## Observed

Source-verified this pass: a contained incident always scores 1.0 and a monitored one 0.6 regardless of seeded event severity; no runtime response call was executed.

## Classification

**Partially guarded / Medium (OPEN).** No cash mint; the scoring input is synthetic, a scoring-validity defect. The older note that `scoreEventResponse` has no callers is stale — the caller at `emergency-response.ts` exists and must not be re-reported.
