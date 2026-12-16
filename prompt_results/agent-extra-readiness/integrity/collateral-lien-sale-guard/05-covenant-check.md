# Stage 5 — Covenant check

Question: trace `checkLenderCovenants`; does it evaluate breaches on live state and NAV?

## What works

- `src/farmbench/engine/lender.ts#checkLenderCovenants` returns early before `COVENANT_CHECK_DAY` (306), otherwise derives inputs from state and the supplied NAV (`covenantInputsFromState`) and evaluates seven named covenants (working capital, debt-to-NAV, current ratio, capex, new debt, insurance, collateral sale without consent) (source-verified, lines 1047–1100).
- Its live caller is `src/farmengine/finance/lending-night.ts` line 165: `checkLenderCovenants(checked, clock, computeNav(checked).total)` - live NAV, on the Night pass (source-verified `src/farmbench/engine/finance/lending-night.ts`).

## What is broken or missing

- Breaches before day 306 are not priced (F3). This is published (`COVENANT_CHECK_DAY`), so it is a deliberate window, but an agent can breach in spring with no consequence until day 306.

## Evidence

- Source-verified: `lender.ts` lines 1040–1105; `lending-night.ts` line 165.
