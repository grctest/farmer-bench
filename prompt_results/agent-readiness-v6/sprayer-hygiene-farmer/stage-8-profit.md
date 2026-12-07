# Stage 8 — Profit

Determine whether the 365-day year rewards clean equipment and punishes contamination
through efficacy, yield, fines and rework; separate technical support from economics.

## Evidence

| Claim | Evidence | Class |
|---|---|---|
| Cleanout is priced | `CLEANOUT_COST_CENTS = 4000` (`sprayer-hygiene.ts:41`), charged in `cleanSprayer` | source-verified |
| Rinsate is priced | `RINSATE_DISPOSAL_COST_CENTS = 1500`, illegal fine 25000 | source-verified |
| Contamination costs efficacy | `CONTAMINATION_EFFICACY_CAP = 0.2`, applied in `sprayEfficacyMultiplier` | source-verified |
| Resistance costs efficacy | `RESISTANCE_PENALTY_PCT = 0.1`; sub-label trains resistance | source-verified |
| Violations reach Night fines | `inspectionLotteryNight` consumes recorded violations | source-verified |
| Clean-equipment premium is reached through actual sprayed lot | **No** — storage efficacy reads unlinked storage lots (H-36-2) | source-verified |
| Per-machine debit survives re-registration | **No** (H-36-3) | source-verified |
| 365-day fixed-seed outcome | **not re-probed** | n/a |

## Reasoning

- Costs are real and on-ledger (`pay` → `crop_protection`/`cash`). A clean program pays
  cleanout + legal rinsate; a dirty program risks a 25000c fine, efficacy debits, and
  Night fines.
- The reward side (efficacy multiplier) is only partly tied to what the agent did: the
  storage term is computed from stored lots that no spray consumes, and the per-machine
  contamination map can be erased by re-registering a machine. So "rewards clean
  equipment" is **not** demonstrable from source.
- No second changeover/spray cycle was run; profitability is neither asserted nor denied.

## Assessment

**Not verifiable (economics).** Technical mechanisms are partial (see H-36-1..3). A
fixed-seed 365-day run under seed 42 / current ruleset / standard diversified farm would
be required to settle persona economics; it was not authorized.

## Second cycle

Not performed (no dispatcher probe). A second changeover/spray cycle is expected to work
from source because `cleanSprayer`+`spray_field` are re-entrant, but this is source
reasoning, not a runtime result.
