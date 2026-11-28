# Stage 8 — Observation, durability and profit — flower-zone specialist

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Observable | zone alerts | `engine/zone-observability.ts#buildZoneAlerts`, `engine/observe-alerts.ts#domainObservationAlerts` | generic only; no flower cut/grade/vase line | source-verified |
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#detailedNavSync` | flower lots in generic inventory bucket | source-verified |
| Durable | invariants | `engine/state/invariants.ts#assertStateInvariants` | generic guards, no runtime replay | source-verified |

## Trace

- Per-zone labor/revenue reconciliation would derive from zone-scoped lots and generic ledger lines; no dedicated zone flower NAV line.
- Year boundary and invariant survival are source-verified only — no fixed-seed run.
- No profitability claim.

## Gaps

- ZO-05 (Medium) observation; ZO-06 (High) cull outlet; no runtime probe.

## Verdict rationale

Zone observation and profit reporting are incomplete in source and cannot be validated at runtime here.
