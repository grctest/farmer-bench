# Stage 7 — Profit — solo do-it-yourself farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

Reconcile a fixed-seed 365-day solo year through owner hours, machinery/fuel, inputs, injury downtime and sales to cash and NAV; repeat and verify terminal state without treating the scripted year as proof.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Ledger | `engine/ledger.ts#postLedgerEntry` | balanced; cash from accounts | source-verified |
| NAV | `engine/scoring.ts#scoreFarmRun` | inventory, debt, receivables, machinery included | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants` | commit boundaries | source-verified |
| Scripted artifact | `runner/scripted.ts#runScriptedFarmYears` | mixed-enterprise, dated | committed-artifact |
| Reference | `README.md:3` | unprofitable seeds 1–3 | committed-artifact |
| Advice | `crewHint` | points at `hire_worker` without `optionalAdvice` flag (SOLO-05) | source-verified |

## Trace

- **Exposed / reachable / executed:** full no-hire loop wired; owner hours and injury downtime are real capacity constraints.
- **Effective / settled:** costs and revenues from state; one posting per event; invariants hold.
- **Repeatable:** second cycle mechanically available.
- **Economic:** no no-hire margin published; the shipped scripted year is dated artifact, unprofitable. Persona profitability **not established** (SOLO-01).
- **Advice gap:** `crewHint` reads as a prerequisite for an out-of-scope tool (SOLO-05).

## What works
Owner-only capacity is sufficient mechanically; no silent crew supplementation found.

## What is broken or missing
SOLO-01 (High) economics evidence; SOLO-05 (Low) `crewHint` labelling.

## How to fix
With operator approval, run a seed-1 no-hire season and assert balanced ledger, terminal day 365 and positive NAV. Label `crewHint` entries `optionalAdvice: true` in `engine/observe.ts#buildObservation`.
