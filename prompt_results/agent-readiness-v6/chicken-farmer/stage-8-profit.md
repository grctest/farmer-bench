# Stage 8 — Profit — chicken farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

Reconcile a fixed-seed 365-day layer/broiler cycle through feed, bedding, health, predation, labor and sale revenue to cash, receivables, inventory and NAV; repeat a cycle and verify invariants.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Ledger | `engine/ledger.ts#postLedgerEntry` | balanced entries; cash recomputed from accounts | source-verified |
| NAV | `engine/scoring.ts#scoreFarmRun`, `engine/scoring-nav-helpers.ts` | herd value, inventory, liabilities included | source-verified |
| Invariants | `engine/state/invariants-livestock.ts#assertPoultryState`, `#assertPredationState`, `engine/state/invariants.ts#assertStateInvariants` | run at commit boundaries | source-verified |
| Fixed-seed reference | `README.md:3`, `docs/reference/scripted-year-baseline.json` | mixed crop-and-layer driver unprofitable on seeds 1–3 | committed-artifact |
| Runtime probe | — | none executed this audit | not re-probed |

## Trace

- **Exposed / reachable / executed:** all revenue and cost paths are wired through registered tools and live Night callers (source-verified).
- **Effective:** state-derived prices and quantities reach settlement; caller labels cannot inflate margin.
- **Settled / durable:** ledger, inventory and NAV reconcile after tick and phase boundaries by construction (source-verified).
- **Repeatable:** a second cycle is mechanically available; no harness crash found by inspection.
- **Economic:** no layer-only or broiler-only fixed-seed margin is published; the mixed reference is unprofitable. Persona profitability is **not established** (CHK-01).

## What works
Balance and invariant machinery is in place; NAV includes poultry assets and liabilities.

## What is broken or missing
CHK-01 (High) — missing persona-specific economic evidence. This is an evidence gap, not a proven impossibility.

## How to fix
With operator approval, run seed-1 layer-only and broiler-only fixed-seed dispatcher seasons, assert ledger balance and terminal day 365, and report NAV deltas as runtime-probed; keep the published artifact untouched.
