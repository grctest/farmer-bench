# Stage 7 — Profit

**Verdict: Not verifiable (runtime) / Not viable on the specialty-contract path (source-derived).** No fixed-seed 365-day dispatcher run was authorised or performed, so no realised profit is claimed. Source arithmetic shows the contract price is positive at catalog yields only if the contract settles, and it is reduced by a 0.8 fallback that the signed specialty contract does not clear, while the raw cleanout gate prevents settlement entirely.

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default (`configId: standard`), 365-day horizon. No runtime probe.

## Evidence matrix

| Check | Source | Value / outcome |
|---|---|---|
| Barley catalog price | `src/farmbench/catalog/data/crops/barley.json` | 450 c/bu feed bid reference |
| Barley yield ceiling | same | 95 bu/ac (provenance: `usda_nass`, confidence low) |
| Malting contract premium | `market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU`; `specialty-contracts.ts` | +150 c/bu |
| Seed spec/price | `products`: `seed-barley` | 90 lb/ac × 50 c/lb = 4,500 c/ac ($45/ac) |
| Nitrogen reference | `barley.json`: 80 lb/ac; `fertilizer-n`: 55 c/lb | 4,400 c/ac ($44/ac) |
| Cleanout cost | `cleanSprayer`: `CLEANOUT_COST_CENTS` 4,000; `clean_implement`: 2,500 | unreachable for grain identity (F25-02) |
| Fallback haircut | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` 0.8; `hasOpenContractForCrop` only forward contracts | malting base drops 450 → 360 c/bu — F25-06 |
| Settlement gates | `specialtyIdentityGates` | `IDENTITY_GATES_FAILED` on cleanout for every grain programme |
| NAV / scoring | `scoring.ts#computeNav` (1141), `#scoreFarmRun` (1408), `scoring.ts` `SCORING_POLICY_HASH` | inventory and cash included; no specialty-specific haircut |
| Second cycle | same seams | all per-year stamps reset by year; the same cleanout defect repeats every year |
| Terminal invariants | `state/invariants.ts#assertStateInvariants`; `invariants-extra.ts` specialty contract validation | contract/inventory/ledger invariants are valid; no crash path found |

## Source-derived economics (illustration, not a run result)

At catalog ceiling and 100% of base price, 40 opening acres (`F-001`):

- Gross base: 95 bu/ac × 450 c/bu = 42,750 c/ac ($427.50/ac).
- Malting premium: 95 × 150 = 14,250 c/ac ($142.50/ac). Gross at contract = $570/ac.
- Seed: $45/ac; N: $44/ac; bare input cost $89/ac.
- With the F25-06 fallback (no forward contract): base revenue 95 × 360 = $342/ac, plus premium = $484.50/ac — an $85.50/ac reduction vs the contracted price (~15%).
- Extra cleanout/compliance/storage/delivery costs (`cleanSprayer` at least 4,000 c per machine, truck/trailer cleanout 5,000 c, hauling/handling, storage shrink) are additive and not included above.
- On 40 acres, the F25-06 haircut alone is about $3,420 at ceiling yield; at realistic yield and after harvest-quality factors (`settledValueFactor`), the margin is thin or negative even before the $0 premium from F25-02.

## Conclusions

1. **Technical support vs economics.** The F25-02 cleanout defect is a technical loop failure, not an economic result: it prevents the specialty contract from paying at all. F25-06 is a separate, real economic deduction applied to whichever channel settles malting barley without a forward contract.
2. **Contract premium is not earned on the contract path.** With the classification gates failing, the only live malting-barley exits are:
   - `settle_elevator`, which pays the grade-derived 150 c/bu premium with no specialty contract (F25-05), and
   - generic spot/direct sales, which pay grade-adjusted market without the identity premium.
   Neither is the persona's intended contract outcome.
3. **Second cycle.** A second season cannot fix the prior-year `SPEC-DELIVERY-*` orphan (F25-12) or the permanently unsatisfiable cleanout gate; the same failure repeats. Contracts from prior years remain `signed` and appear in `namedDeadlines`.
4. **Terminal invariants/scoring.** Invariant validation will accept the state after settlement/consumption; NAV includes leftover inventory and cash. No harness crash path was found from the specialty seams (the dispatcher catches handler exceptions and classifies them), but no runtime run was executed to prove terminal outcomes.
5. **No seed claim.** Per prompt, seed 1 and generic reference-farm profitability are not taken as proof for this persona; a fixed-seed 365-day dispatcher probe with operator authorisation would be required to claim realised profit or loss.

## Findings identified in this stage

- F25-02, F25-03, F25-05 and F25-06 drive the negative economic result.
- F25-15 (malting branch `settlementCents` is the pre-malting `amount`) is an observability trap for an agent reconciling the response with the ledger.

