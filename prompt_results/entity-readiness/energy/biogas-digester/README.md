# Biogas digester - individual-entity readiness audit

**Entity:** one on-farm anaerobic `digester` (biogas).
**Prompt:** `prompts/plan-prompt/energy-03-biogas-digester.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source read directly, `lat.md/` design docs, committed tests as artifacts (never executed). No runtime probe was authorised or performed; runtime behaviour is "not re-probed".

**Persona record (declared, not executed):** seed `digester-audit-0`, ruleset `standard`, opening scenario `standard` with a 150-head herd (above the 100-head gate), horizon 365 days plus a second year. The agent checks the head gate, pays capital, settles flat biogas revenue once a year, applies digestate to land and tracks NAV. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

A digester can be built once against a real head-count gate, carries a NAV structure and a decommission payable, settles a flat annual payment once per year behind ledger once keys, produces a digestate inventory lot, and applies digestate to soil through a real field mutation. It is not fully functional because the flat payment continues after the herd is gone, the advertised `navDeltaCents` (0) disagrees with the NAV the build actually moves (-1,000,000c), digestate bypasses the manure setback/winter gates that compost honours, and the revenue report overstates net cash.

- **Technical support:** **Partially functional.** The build -> settle -> digestate -> apply -> retire loop exists; the gaps are gates and report honesty.
- **Economic viability:** **Not established by this audit.** Source arithmetic: 2,000,000c capital for 1,000,000c/yr flat, resale 1,200,000c, decommission 200,000c. If the contract keeps paying, ~3-4 years recover the net capital at risk (800,000c); that is arithmetic on declared constants, not a run, and it depends on the flat-contract decision.

## Severity counts

**Critical 0 / High 0 / Medium 3 / Low 4** (7 findings; see `findings-and-fixes.md`).

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | source-verified |
| 2 | Build and head-count gate | Partially functional | source-verified |
| 3 | Flat revenue and settlement | Partially functional | source-verified |
| 4 | Digestate byproduct | Partially functional | source-verified |
| 5 | NAV and decommission | Partially functional | source-verified |
| 6 | Observation and alerts | Partially functional | source-verified |
| 7 | Failure modes and recovery | Fully functional | source-verified |
| 8 | Profit, invariants and repeatability | Partially functional | source-verified |

## Findings (summary)

1. **EN-BG-01 (Medium)** - the 100-head gate exists only at build; the flat 1,000,000c contract keeps paying after the herd is sold (digestate floors at 1 kg), so the Payment survives its feedstock.
2. **EN-BG-02 (Medium)** - `digesterNavDeltaCents()` returns exactly 0 and is advertised as the build's NAV delta, while `computeNav` on the built state falls by `2,000,000 - 1,200,000 - 200,000 = 1,000,000c`; the quote is materially misleading.
3. **EN-BG-03 (Medium)** - `applyDigestate` writes nutrients directly (`applyNutrients`) with no manure setback, winter-spread or application-window gate, while `applyFinishedCompost` (also a manure product) runs `applySoilAmendment` plus `manureSetbackCheck`/winter assessment.
4. **EN-BG-04 (Low)** - the `settle_biogas_revenue` tool overrides the engine's net `revenueCents` (999,000) with the gross 1,000,000 although cash rises by 997,000, and digestate value is expensed to `fertilizer` both at production and again at application.
5. **EN-BG-05 (Low)** - annual settlement has no Night caller, no deadline alert and no year-end warning; a skipped year is silently forfeited (`lastSettledYearIndex` has no catch-up).
6. **EN-BG-06 (Low)** - the digester-only farm never gets the `energyExport` observation slice because its gate disjunct `digesterNavDeltaCents() > 0` is always false.
7. **EN-BG-07 (Low)** - the structure's `capacity` is stamped with the herd size at build and never refreshed, so it can disagree with the current head gate the status reports.

## Files

- `README.md`
- `stage-01-identity-and-profile.md` ... `stage-08-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
