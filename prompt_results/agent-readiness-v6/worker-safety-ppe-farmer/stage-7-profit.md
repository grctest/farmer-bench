# Stage 7 — Profit — worker-safety and PPE farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:77,131,146`; `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |
| Repeatable and economical | not verifiable | no fixed-seed 365-day run; no safety/PPE opportunity (WSP-7) | not re-probed |

## Complete trace

Certification/PPE/compliance spend, injuries, lost labour, claims, sick pay, cash and NAV reconcile through the ledger/scoring seam. The prior WSP-5 "no lane" gap is **RESOLVED**: a named `v6-worker-safety-ppe-farmer` lane is registered and runnable, but it is an admitted 90-day `proxy:true` synthetic-lot lane and does not price injury prevention or incident counts. Technical support is reported separately from economics; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- **WSP-5 — RESOLVED** (named proxy lane now exists; economics still not priceable from source).
- **WSP-7 (Low)** — no enabling opportunity for safety levers.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — WSP-7 remains open in current source. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
