# Response is advisory

**Verdict: partially guarded.** The response score mints no cash, but it is computed from a hardcoded severity and can be maxed for any incident.

## Intent

Prompt §3.5 requires a response score not to mint cash or silently erase unmitigated loss; `lat.md/scoring#Failure attribution` grades response quality separately from indemnities.

## Reality (source-verified)

- `src/farmbench/engine/events.ts#scoreEventResponse:793-810` — base is 1 for `severity:'high'`, 0.6 medium, 0.3 low; `mitigated` keeps base, `monitored` gives `base*0.6`, `none`/`ignored` lower it.
- `src/farmbench/tools/registry/emergency-response.ts:52-77` — `respond_to_incident` calls `scoreEventResponse` with a literal `{severity:'high', stage: contained ? 'resolved' : 'active'}` and response `contained ? 'mitigated' : 'monitored'`. The actual incident's severity and stage are never read.
- `respondToIncident` (engine) mutates incident progress; the returned `responseScore` is pure result data — no ledger entry, receipt or NAV bucket is written from it in the traced handler.
- `src/farmbench/engine/events.ts#createEventSystem` applies loss to the ledger independently of the response score.

## Observed

Source-verified only. A contained incident always scores 1.0 and a monitored one 0.6, regardless of seeded event severity; no runtime response call was executed.

## Classification

**Partially guarded / Medium.** No cash mint; the scoring input is stale/synthetic, which is a scoring-validity defect. The earlier audit note that `scoreEventResponse` has no callers is stale — the caller exists at `emergency-response.ts:68`.
