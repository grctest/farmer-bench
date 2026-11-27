# Stage 8 — Evidence and settlement

**Question:** over a fixed-seed 365-day year, is there observable evidence that all four guarantees held?

**Source-verified assessment — the guarantees hold in source; the requested year run was not executed.** `bun` is unavailable, so no `--seed 1` dispatcher probe is claimed. The evidence surface an operator should archive is:

- `manage_consultation request` → `costCents` and the ledger `professional_fees`/`cash` pair (fee);
- `consultationAlerts` → `arrivalDay` while pending, then the `request.suggestion`/`confidence` after the Night pass at `finance-system.ts:145` (latency);
- `requestConsultation` rejection of an out-of-scope topic and the one-topic `SPECIALIST_TOPICS` table (scope);
- `DUPLICATE_CONSULT`/`RECORD_CAP_EXCEEDED` results plus the published `used/max` counters (cap).

**Observability gap:** `consultationAlerts`'s "advice" branch is restricted to `agronomist`+`crop` fresh replies (`consultation.ts:1270-1287`) and its "expired" branch to `union_rep`+`labour`. Resolved vet, nutritionist, accountant and lawyer replies never appear in the observation tail with their suggestion/confidence; the agent must call `manage_consultation status` to see them. The fee was paid but the advice is not proactively surfaced.

**Verdict:** functional with a presentation gap. **Fix:** generalize the advice branch to every fresh resolved reply, with `suggestion`, `confidence`, `conflictOfInterest` and the domain's enabling tool.
