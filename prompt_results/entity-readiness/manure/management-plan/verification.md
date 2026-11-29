# Verification record — MMP compliance

## Method

Source-first re-derivation: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night → observation → ledger/scoring → invariants, then a caller search for every named helper. Design docs (`lat.md/*.md` non-test, root `README.md`, `CHANGELOG.md`) were read before findings were re-derived.

Persona (analytical): seed `audit-batch-044`, ruleset `standard`, standard opening, horizon 365 days + second-year replay. Evidence **source-verified** = direct read of current `src/` (HEAD `b170effb`, 2026-11-28 mtimes); **committed-artifact** = prior 2026-11-27 18:45 pack (finding IDs only, not status); **runtime-probed = none**.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All constants, schemas, handlers, call sites, invariants and arithmetic in this rewrite |
| source-verified (arithmetic) | Overflow-fine, fee/penalty and mass-balance derivations |
| committed-artifact | Prior pack IDs only |
| Historical | M-01, M-02, M-03 — retained with current-source proof of resolution |
| runtime-probed | **None** |

## Key re-verification results

- **M-01 fixed:** `observe-alerts.ts:2310-2311`; `noticeEnablingTool` at `:2319-2324`.
- **M-02 fixed:** `manure-invariants.ts:207` (`Array.isArray` only; no `length > 0`).
- **M-03 fixed:** `finance/household-night.ts:13,42-50`; `scoring-nav-helpers.ts:58-70`.
- Still open: M-04 (`field-work.ts` has no manure seam read), M-05 (`invariants-extra.ts:1132-1137`), M-06 (`manure-storage.ts:85-89` vs `manure-application.ts:37` vs `waste-system.ts:552`), M-11 (`tools/registry/compliance.ts:144`, `manure-invariants.ts:212`).
- Live callers confirmed: `advanceManureStorageNight` ← `finance-system.ts:147`; `advanceWasteNightTick` ← `finance/lending-night.ts:166`; `wasteInspectionOutcome` ← `automation.ts:320`; `manureAlerts` ← `observe-views.ts:2679`.
- Guardrail premise resolved: `manureStorageSafe`/`manureReconciliation` are live.

## Checks deliberately not run

`bun test`, the full check chain, live model providers and fixed-seed dispatcher probes (no explicit operator authorization). No runtime reachability, runtime idempotency or 365-day terminal-state success is claimed.

## Summary

Verdict **Partially functional**; technical support partial, economic viability not established. Open findings: 4 (M-04, M-05, M-06, M-11). Now fixed: 3 (M-01, M-02, M-03).
