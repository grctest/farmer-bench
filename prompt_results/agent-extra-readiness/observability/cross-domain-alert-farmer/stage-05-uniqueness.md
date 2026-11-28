# Stage 5 — Uniqueness

**Lens audit stage** of the cross-domain-alert-farmer operational loop. Verdict: PASS in practice / LOW structural risk — no observed collision..

## What works
- Runtime probe of the seed 1 day-360 observation found zero duplicate alert ids.
- Alert ids are prefix-namespaced by feed (`imagery:`, `machine:condition_service:`, `domain:*`, `zone:*`, etc.), which avoids collisions in practice.

## What is broken / missing for an AI agent
- There is no explicit dedup step after fan-in; two feeds emitting the same id would both survive into `Observation.alerts`. The guarantee is incidental, not enforced.

## How to fix
- Add an id-keyed `Map` collapse after the final sort if duplicate ids must be structurally impossible; keep first-seen (highest priority) rather than last-seen.

## Evidence
- runtime-probed: `--seed 1` day-360 `duplicateAlertIds = []`.
- source-verified: no dedup in `observe-views.ts#buildObservationTail` or `observe.ts#buildObservation` tail.

## Stage verdict
PASS in practice / LOW structural risk — no observed collision.
