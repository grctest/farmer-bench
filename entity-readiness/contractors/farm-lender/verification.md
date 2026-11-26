# Verification — farm lender audit

## Verdict rollup

| Dimension | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable (source-only)** |
| Findings | Critical 2 · High 7 · Medium 3 · Low 3 |

Source-only audit: a defect or an impossibility can be established from source; runtime success cannot. No dispatcher probe, `bun test`, full check chain or live provider was run.

## Audit context

| Item | Value | Class |
|---|---|---|
| Seed | Not probed (published profitable reference seed is 3, not used as lender evidence) | CA |
| Ruleset | `standard` (README default) | CA |
| Opening scenario | canonical `standard` (`engine/state/opening-scenarios.ts:23`) | SV |
| Horizon | 365 days / 1460 ticks (`core/calendar.ts`) | CA |
| Review / due / covenant days | 1–30 / 275 / 306, all inside the horizon | SV-arith |
| Runtime status | **Not re-probed** — dispatcher probes not authorized | — |

## Commands actually run

Read-only inspection only: directory listings; direct file reads of the §1 docs and `src/`; grep counts of tool registrations and helper callers; a Python read of `src/farmbench/tools/input-schema-fallbacks.json` to enumerate per-tool schema keys. No build, test, check, probe, provider or network command was executed. No source, test, catalog, config or `lat.md/` file was modified. Sibling folders were not touched.

## Evidence-class audit

| Class | Used for | Rule applied |
|---|---|---|
| SV (source-verified) | Current `src/` traces: registry, handlers, engine mutations, Night callers, ledger/scoring, invariants, result-code inventory | Governs the verdict |
| SV-arith | 150/200 bps guarantee math, 25,000¢ × breaches, day positions in the horizon | Derived from cited source constants only |
| CA (committed-artifact) | Design docs, README, CHANGELOG, published reference profitability | Dated intent, never proof of current behavior |
| HIST | Not used to establish status | — |
| RP (runtime-probed) | **None** | No runtime success claimed |

## Trace coverage (TOOL_REGISTRY → settlement)

| Link | Covered | Evidence |
|---|---|---|
| `TOOL_REGISTRY` / `findTool` / `toolsForPhase` | Yes | `tools/registry.ts:380-483` |
| `providerVisibleTools` / `exportToolSchemas` | Yes | `tools/registry.ts:520-522,586-645` |
| `availableToolsForState` | Yes | `tools/registry.ts:498-517` |
| `validateToolArgs` / `normalizeToolArgKeys` | Yes | `runner/tool-validation.ts:39-71`; `tools/registry-types.ts:206-317` |
| `invokeTool` dispatch, idempotency, result-code narrowing | Yes | `runner/dispatcher.ts:584-619,774-806,1384-1527` |
| Handlers | Yes — all eight credit tools | `tools/registry/finance-credit.ts:104-941` |
| Engine mutation | Yes | `engine/lender.ts`, `engine/credit.ts`, `engine/finance.ts` |
| Scheduler / Night | Yes | `engine/finance/lending-night.ts`, `engine/finance-system.ts`, `engine/tick.ts` |
| Observation / alerts | Yes | `engine/observe.ts`, `engine/observe-alerts.ts`, `tools/registry/finance.ts` |
| Ledger / scoring / invariants | Yes | `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts` |
| Caller search for named helpers | Yes | `lienSaleGuard`, `lenderReviewWindowOpen`, `operatingLineLimit`, `lenderStandingBand`, `withCovenantCapex`, `lender_consent:new_debt`, all result codes |

## 7-gate rollup

| Gate | Stages passing | Stages partial / failing |
|---|---|---|
| Exposed | 1–13 | — |
| Reachable | 1–13 | — |
| Executed | 1,2,3,4,5,6,7,9,10,11,12,13 | 8 (unregistered codes) |
| Effective | 1 | 2,3,4,5,6,7,8,9,10,12,13 partial; 11 fail |
| Observable + recoverable | 1,2,3,4,5,6,10,11,12 | 7,8,13 partial |
| Settled + durable | 1,2,3,5,7,9,11 | 4,6,10,12,13 partial |
| Repeatable + economical | None fully | 1–11,13 partial; 12 not verifiable |

## What each gate's failure rests on

- **Effective:** FL-03 (terms display-only), FL-04 (no-filing bypass), FL-09 (bands inert), FL-10 (stale step-up).
- **Executed / recoverable:** FL-01, FL-05 (unregistered result codes become harness faults).
- **Settled / durable:** FL-02 (debt/ledger divergence), FL-10 (cross-year markers).
- **Repeatable / economical:** no authorized runtime probe; the only committed profitability evidence is whole-farm and explicitly not lender-attributable (CA).

## Consistency checks performed

- Stage docs cover §3 stages 1–13 exactly; each carries an evidence matrix, full trace and 7-gate table.
- Every finding ID referenced by a stage document exists in `findings-and-fixes.md`.
- Registration counts: `request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold`, `get_lender_status`, `borrow_operating_line` each appear as `name:` exactly once.
- Result-code inventory check by source inspection: `ADVISORY_ONLY`, `UNKNOWN_COLLATERAL`, `PAYOFF_REQUIRED` absent from `TOOL_RESULT_CODES`; all other codes emitted by the eight credit handlers are present or canonical aliases.
