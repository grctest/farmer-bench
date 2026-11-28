# Stage 8 — Profit — cow farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

A 305-day lactation with dry-off, a calf-to-finish cycle or a replacement path must pay back inside 365 days after feed, veterinary, manure, processing and financing costs.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Ledger | `engine/ledger.ts#postLedgerEntry` | balanced entries; cash recomputed from accounts | source-verified |
| NAV | `engine/scoring.ts#scoreFarmRun` | herd value, inventory, debt, receivables included | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants`, `engine/state/manure-invariants.ts#assertManureApplicationRecords` | commit boundaries | source-verified |
| Fixed-seed reference | `README.md:3`, `docs/reference/scripted-year-baseline.json` | mixed crop-and-layer driver unprofitable on seeds 1–3 | committed-artifact |
| Runtime probe | — | none executed | not re-probed |

## Trace

- **Exposed / reachable / executed:** all cost and revenue paths wired through registered tools and live Night passes (source-verified).
- **Effective:** prices, quality and quantities engine-derived; no caller label inflates margin.
- **Settled / durable:** cash, receivables, herd value and NAV reconcile after tick/year boundary by construction.
- **Repeatable:** second lactation/finish cycle mechanically available.
- **Economic:** no cattle-only fixed-seed margin is published; reference is unprofitable. Persona profitability **not established** (COW-01).

## What works
Balance and invariant machinery is complete; costs reconcile through canonical ledger.

## What is broken or missing
COW-01 (High) — missing persona-specific economic evidence.

## How to fix
With operator approval, run seed-1 dairy-only and beef-only fixed-seed seasons, assert balanced ledger and positive NAV, and record as runtime-probed; keep the published artifact untouched.
