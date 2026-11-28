# Verification — biogas digester

## Method and labels

Source-only audit against current `src/` and `lat.md/`; no `bun test`, full check chain, live provider or dispatcher probe. Evidence classes: **source-verified** (this audit's direct reads), **committed-artifact** (dated CHANGELOG entries only), **runtime-probed** (none), **historical** (prior packs, non-authoritative). Arithmetic is source-derived and can prove an impossibility, not dispatcher success.

Persona: fixed seed not probed; ruleset `standard`; opening scenario = sub-100-head herd and cash ≥ 2,000,000¢; horizon 365 days / four-phase clock.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Head gate 100; capital 2,000,000¢; flat 1,000,000¢; digestate 10 kg/head × 2¢; flat flag | `engine/diversified-enterprises.ts:258,283,284,287-289,296` | source-verified |
| Build refuses <100 head, charges once, creates NAV structure, posts nothing on failure; duplicate `ALREADY_BUILT` | `engine/diversified-enterprises.ts:908-996` | source-verified |
| Flat payment once/year with specific `ALREADY_SETTLED`; amount from state record, no caller amount | `engine/diversified-enterprises.ts:999-1089` | source-verified |
| Digestate lot minted and consumed into soil once per field/day with `NO_DIGESTATE_INPUT`/`ALREADY_APPLIED` | `engine/diversified-enterprises.ts:1092-1201` | source-verified |
| NAV delta = 200,000¢; status exposes gate/due day/digestate lots/next tool | `engine/diversified-enterprises.ts:899-904`; `tools/registry/diversification.ts:565-601` | source-verified |
| Observation mislabels NAV delta as annual revenue | `engine/observe-views.ts:1064-1071` | source-verified |
| Decommission posts proceeds, no digester liability | `tools/registry/diversification.ts:749-780`; `engine/diversified-enterprises.ts:397-404` | source-verified |
| Power is a live build precondition; grid-down leaves the gate closed | `engine/power-system.ts:155-164`; `engine/diversified-enterprises.ts:925-935` | source-verified |
| Tick/ledger/NAV/invariant path exists | `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts:757,1484`, `engine/state/invariants.ts` | source-verified |
| Prior remediation passes exist | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day dispatcher run was executed; no claim of runtime success, terminal-state reachability or seed-specific profitability is made.
- Economic result is source-derived only: capital −2,000,000¢ plus +1,000,000¢ flat revenue and +2,000¢ digestate at 100 head → cash-negative year one before operating costs. One seed or generic reference profitability does not establish this entity's profitability.
- Weather/solar signal and the optional power-continuity bucket were checked only as upstream/neutral context (`engine/observe-views.ts`, `engine/scoring.ts:913`), not credited to the digester.

## Scope guardrails

Audit stayed on the digester and its power/energy dependency. Fields, storms, lenders and the grid were touched only where a digester action depends on them; the power-continuity bucket is treated as neutral with no producer. No file outside the 8 assigned `prompt_results/entity-readiness/{energy,equipment}/...` folders was modified.
