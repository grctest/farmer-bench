# Stage 05 — NAV and decommission — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Verify `digesterNavDeltaCents` reaches NAV once and the digester is not double-counted with power/environmental NAV buckets.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` (`navDeltaCents`, `diversified-enterprises.ts:920,993`), `retire_enterprise` target digester |
| Registration + availability predicate | status read-only; retire requires digester |
| Handler | structure resale `round(capital × 0.6)` (:981); NAV via `computeNav`/`computeDetailedNav` (`scoring.ts:757,1484`) |
| Engine mutation | capital posting at build; disposal proceeds at retire (`diversification.ts:756-779`) |
| Scheduler / Night caller | scoring at reflection |
| Persisted state + invariants | structure condition-bound write-down (`scoring.ts:285,346`) |
| Observation / alert | `condition`, `navDeltaCents` disclosed |
| Ledger / NAV settlement | `digesterNavDeltaCents() = 1,000,000 + round(2,000,000×0.6) − 2,000,000 = 200,000` (:899-905) |
| Exact source symbols | `diversified-enterprises.ts:899-905,981`; `scoring.ts:285,346,757,1484`; `diversification.ts:749-803` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | NAV delta reaches NAV | `scoring.ts:757,1484`; structure basis :981 | source-verified | PASS |
| 2 | no double count with power/EQ buckets | structure condition write-down single-sourced :285,346 | source-verified | PASS |
| 3 | decommission liability on digester | no liability stamped; retire posts proceeds only (`diversification.ts:749-803`) | source-verified | GAP — F-BG-02 (Low) |

## Gate assessment

NAV gates PASS; decommission-liability scope note is F-BG-02 (Low, open). No cash mint.

## Findings pinned to this stage

F-BG-02 (open, Low).

## Stage verdict

Digester NAV is single-sourced; no decommission liability is booked. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. Only a Low decommission-liability scope note remains; no High or Critical finding is open. Post-remediation context: Decommission discharge — `retire_enterprise` target:energy from `diversified-enterprises.ts`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
