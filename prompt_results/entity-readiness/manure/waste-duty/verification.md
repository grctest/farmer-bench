# Verification record — Waste duty

## Method

Source-first re-derivation: `TOOL_REGISTRY` → provider-visible/schema export → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → Night → observation → ledger/scoring → invariants, plus a caller search for every named helper. Design docs (`lat.md/*.md` non-test, root `README.md`, `CHANGELOG.md`) read before findings were re-derived.

Persona (analytical): seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay. Evidence **source-verified** = direct read of current `src/` (HEAD `b170effb`, 2026-11-28 mtimes); **committed-artifact** = prior 2026-11-27 18:45 pack (IDs only); **runtime-probed = none**.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All constants, schemas, handlers, call sites, invariants and arithmetic |
| source-verified (arithmetic) | Fine/fee and mass-balance derivations |
| committed-artifact | Prior pack IDs only |
| Historical | M-01, M-02, M-03 — retained with current-source proof of resolution |
| runtime-probed | **None** |

## Key re-verification results

- **M-09 reproduced:** `automation.ts:320-327` omits rider args; `waste-system.ts:648,656-670,687-724`; no activation tool found.
- **M-10 reproduced (partial):** `livestock-husbandry.ts:1496-1497` realism gate; `finance/lifecycle-night.ts:47-52`; `finance-system.ts:136`.
- **M-04 reproduced:** `tools/registry/field-work.ts` has no manure seam read.
- **M-05 reproduced:** `invariants-extra.ts:1132-1137`.
- **M-06 reproduced:** `manure-storage.ts:85-89`, `manure-application.ts:37`, `waste-system.ts:552`.
- **M-01/M-02/M-03 fixed:** `observe-alerts.ts:2310-2311`; `manure-invariants.ts:207`; `finance/household-night.ts:13,42-50` + `scoring-nav-helpers.ts:58-70`.
- Live callers: `advanceWasteNightTick` ← `finance/lending-night.ts:166`; `wasteInspectionOutcome` ← `automation.ts:320`; `advanceManureStorageNight` ← `finance-system.ts:147`; `manureAlerts` ← `observe-views.ts:2679`.
- Guardrail premise (`manureStorageSafe`/`manureReconciliation` uncalled) resolved as false.

## Checks deliberately not run

`bun test`, the full check chain, live model providers and fixed-seed dispatcher probes (no explicit operator authorization). No runtime success claimed.

## Summary

Verdict **Partially functional**; economic viability not established. Open findings: 5 (M-04, M-05, M-06, M-09, M-10). Now fixed: 3 (M-01, M-02, M-03).
