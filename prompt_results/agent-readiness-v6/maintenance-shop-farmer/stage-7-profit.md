# Stage 7 — Profit — maintenance-shop farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** for mechanism, **committed-artifact** for the reference baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable and economical | not verifiable | no fixed-seed 365-day dispatcher run executed | not re-probed |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:63,131,146` (`proxy:true`, `CF-PERSONA-LOT`, `end_phase`, 90 days); `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |

## Complete trace

Parts, service, repair, fuel, labour, downtime, avoided breakdown loss, resale basis, cash and NAV are wired through the ledger/scoring seam. The prior MSH-10 "no lane" gap is **RESOLVED**: a named `v6-maintenance-shop-farmer` lane is registered and runnable. That lane is an admitted proxy that prices a synthetic graded lot rather than scheduled-versus-reactive service, so it cannot establish persona profitability; the committed reference leaves all three published seeds unprofitable. No seed-1 or generic-reference profitability claim is made, and technical support is reported separately from economics.

## Findings touching this stage

- **MSH-10 — RESOLVED** (named proxy lane now exists; economics still not priceable from source).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — MSH-12, MSH-06 remain open in current source. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`. Historical stage analysis above is retained; no runtime probe was run.
