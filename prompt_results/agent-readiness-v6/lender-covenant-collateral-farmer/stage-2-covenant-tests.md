# Stage 2 — Covenant tests (lender-covenant farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
Read-only previews versus the Night check: day/package prerequisites, state-derived ratios, breach ordering, waiver fees, rate step-ups, cure/default timing, repeated-night idempotency.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `check_lender_covenants` preview entry; Night covenant system registered via lifecycle. | source-verified |
| Reachable | Day/package prerequisites enforced in `covenantInputsFromState:754`. | source-verified |
| Executed | `checkLenderCovenants:798` calls `covenantResults:332`, `covenantRemedy:403`; Night `covenantsNight:147`. | source-verified |
| Effective | Waiver fees/rate step-ups posted on newly priced breaches; duplicate-night guard in Night system. | source-verified |
| Observable/recoverable | Status discloses breaches, enabling tools, cure windows. | source-verified |
| Settled/durable | Covenant markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Repeated Night check charges once per breach; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `check_lender_covenants` preview (read-only), Night covenant check (system-driven).
- **Registration/availability:** finance/foundation registry entries; `TOOL_REGISTRY:579`.
- **Handler:** preview handler; Night system.
- **Engine mutation:** `lender.ts#covenantInputsFromState:754`, `#covenantResults:332`, `#covenantRemedy:403`, `#checkLenderCovenants:798`; `lending-night.ts#covenantsNight:147`.
- **Scheduler/Night caller:** Night check is the authoritative writer; preview does not mutate.
- **Persisted state/invariants:** covenant results/fee markers; `assertStateInvariants:115`.
- **Observation/alert:** `get_lender_status:1060`, `buildObservation:2702`.
- **Ledger/NAV:** waiver fee posts once via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/lender.ts:332,403,754,798`; `src/farmbench/engine/finance/lending-night.ts:147`.

## Positive path
File package, pass all covenants; assert no waiver fee and clean status.

## Negative / guard path
Breach a covenant; assert ordered breach result, one fee and enabling tool for cure.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
