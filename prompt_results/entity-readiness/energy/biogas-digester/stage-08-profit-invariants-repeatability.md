# Stage 08 — Profit, invariants and repeatability — Biogas digester

Gate classification: **Technical PASS in source / economics Not established**.

## Claim under audit

Reconcile a year through 2,000,000¢ capital, 1,000,000¢ flat revenue and digestate value; repeat a second year; verify invariants.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `build_digester` → `settle_biogas_revenue` → `apply_digestate`; `get_enterprise_status` |
| Registration + availability predicate | exposed once, state-derived gates |
| Handler | build :908-996; settlement :999-1089; digestate :1092-1200 |
| Engine mutation | capital −2,000,000¢; flat +1,000,000¢; digestate `head × 10 × 2¢` into inventory then soil |
| Scheduler / Night caller | `runTick` (`tick.ts:80`); `postLedgerEntry` (`ledger.ts:141`) |
| Persisted state + invariants | `lastSettledYearIndex` (:1082-1085), `lastDigestateYearIndex` (:1176); `assertStateInvariants` (`invariants.ts:115`), `invariants-extra.ts:291` |
| Observation / alert | status/observation read persisted truth |
| Ledger / NAV settlement | balanced postings; `computeNav` (`scoring.ts:757`), `scoreFarmRun` (:968) |
| Exact source symbols | `diversified-enterprises.ts:283-284,899-905,908-1200` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | capital + flat revenue arithmetic | :283-284,952-955,1018-1034 | source-verified | PASS |
| 2 | digestate value | :1016-1017,1052-1074 | source-verified | PASS |
| 3 | second-year settlement persistence | `lastSettledYearIndex` :1082-1085 | source-verified | PASS (code path) |
| 4 | invariants survive | `tick.ts:80`; `invariants.ts:115` | source-verified | PASS |
| 5 | fixed-seed 365-day run | none executed | runtime-probed | NOT PROBED |

## Gate assessment

Technical support PASS; Repeatable/economical not runtime-probed; economics not claimed.

## Findings pinned to this stage

None. Economics explicitly not claimed.

## Stage verdict

Source supports a repeatable invariant-safe digester year; no fixed-seed run was executed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
