# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed year shows custom-hire value landing in cash/receivables/NAV/buyer standing. **Cash does land in a committed scenario, but that scenario uses the caller-price path and records no offer, cap trace, late penalty, standing delta or NAV bucket.**

## What works

- `docs/reference/scripted-year-baseline.json` includes `mechanicScenarios[custom_hire]` with `core: true`, `outcome: completed`, `ledgerBalanced: true`, `targetAccount: cash`, `targetValueFlowCents: 6000` and `toolCodes: [{tool:'record_ancillary_income', code:'OK'}]`, driven by `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1198-1206,1230`). [[lat.md/validity-evidence#Validity evidence#Baselines]]
- Source-verified caller chains cover all five section-4 helpers in the live handler: `ancillaryDominanceGuard` (`finance.ts:1767`), `cappedAncillaryIncomeCents` (`:1785`), `customWorkLateLiabilityCents` (`:1839`), `customWorkMarginCents` (`:1841`) and `customWorkStandingHit` (`:1988`). None is dead code. [[lat.md/enterprise-economics]]
- The reference year's cash/reputation effects are real; `postLedgerEntry` balancing is checked by `reference:check` (`scripts/check-reference-year.ts`) and the published `profitable` flags are verified bidirectionally.

## What is broken or missing for an AI agent

- **F-01/F-09 — the artifact exercises the seam, not the intended offer gate.** The driver supplies `rateCents: 10_000, units: 1` with no `post_custom_offer` (`scripted.ts:1202-1204`), so the +6,000 cash flow is caller-priced. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- **F-06 — no full-season trace.** The mechanic scenario has no 365-day custom-hire driver; `runScriptedFarmYear` never posts offers, so there is no evidence of per-phase cap accumulation, season ceiling, late liability, standing propagation or NAV contribution across a year.
- **F-02/F-03 — the recorded fields cannot falsify the two biggest gaps.** The artifact records only profit/NAV/hash/tool codes, so a cap-exhausted late job with zero penalty would still pass; no `recordedThisPhaseCents`, `liabilityCents`, `standingHit`, `buyerStandingAfter` or neighbour-standing field is present.
- **Published prose drift:** `README.md:3` and `[[lat.md/validity-evidence#Validity evidence#Baselines]]` quote seed profits −478,835/+945,707/+1,469,650 while the artifact records −470,673/+883,993/+1,511,275; the checked artifact is authoritative.
- **F-06 — the exploit bot cannot detect the gap.** `ancillary_ghost` is synthetic (`validity/exploits.ts:414-417,525-528`), so validity publication does not catch caller-priced or consequence-free custom work.

## How to fix

1. Add a `custom_hire` season driver that posts offers, settles across several phases, books one late job to a real neighbour after cap exhaustion, and records cash deltas, `recordedThisPhaseCents`, settled offer ids, `liabilityCents`, standing scores and NAV.
2. Make the `ancillary_ghost` bot drive the real dispatcher tool and assert zero profit/standing-free outcomes fail closed.
3. Reconcile the baseline prose with the committed artifact and enforce the same numbers in `reference:check`.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (`mechanicScenarios[custom_hire]`, `attempts`); `scripted.ts:1198-1206,1230`; `finance.ts:1668-2014`; `validity/exploits.ts:258-261,414-417,525-528`; `README.md:3`; `[[lat.md/validity-evidence#Validity evidence#Baselines]]`. No fixed-seed probe result is available (F-10).
