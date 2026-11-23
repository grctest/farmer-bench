# Stage 8 — Settlement and evidence

The end-of-year question is whether the specialty premium is observable as real value. The cash mechanics do land in NAV: `postSpecialtySettlement` writes a balanced ledger entry and recomputes `finance.cashCents`, which `computeNav` uses as the cash bucket. The committed 365-day baseline is profitable on all three fixed seeds, but it was produced by the grain `sell_spot` path, contains no specialty call, and no counterfactual compares an identity-preserved sale against generic grain. Buyer standing and receivables remain untouched by specialty settlement.

## What works

- Premium-to-cash is real: `identityPreservedSettlementCents` output is posted in full (not a flat commodity amount) by `postSpecialtySettlement` (`src/farmbench/tools/registry/markets-specialty.ts:809-820,1051-1085`), and `tests/unit/tools/wave-b-premiums.test.ts:155-174,317-344` asserts the ledger cash delta equals `payableCents` with a balanced ledger.
- Cash is a scored asset: `computeNav` builds a `cash: state.finance.cashCents` bucket (`src/farmbench/engine/scoring.ts:477-482,372`), and `scoreFarmRun` uses opening/terminal NAV for profit. A specialty sale therefore changes terminal NAV through the same path as any other cash sale ([[lat.md/scoring#NAV and outcomes]]).
- The committed artifact is internally complete: `docs/reference/scripted-year-baseline.json:14-45` records seed 1 `profitCents: 435967` (`profitable: true`, opening NAV 21,166,000 → terminal 21,601,967), seed 2 `1521078`, seed 3 `1860325`, with `harvestedCropLots: 1` on each. [[lat.md/validity-evidence#Baselines]]
- `tests/unit/engine/ip-identity-state-gates.test.ts:279-310` proves a saved-trait-seed breach debits cash by 50,000c and writes a `losses` posting, so at least one identity failure has an auditable cash effect.

## What is broken or missing for an AI agent

- **No specialty evidence in the reference year (F-13).** `src/farmbench/runner/scripted.ts` has no `settle_specialty_contract`/`sign_specialty_contract` call; the driver dries and delivers grain before `sell_spot` (`lat.md/runner-scripts.md:11`). The profitable baseline therefore cannot demonstrate that a programme premium moved NAV; it only demonstrates the generic grain path. There is no `specialty_*` lifecycle driver, band or scenario in `src/farmbench/runner/lifecycle-drivers.ts`.
- **No counterfactual.** `src/farmbench/validity/counterfactual.ts` compares archived outcomes but nothing asserts that an IP lot settled as a specialty programme yields higher terminal NAV than the same lot sold as generic grain. With F-09 (cosmetic contamination downgrade) and F-06 (caller-capped premium), a "premium" could be present in response data without a defensible NAV delta.
- **Buyer standing and receivables are not affected (F-10).** No reputation import or standing delta exists in `markets-specialty.ts`; the delivery-slot machinery (`:999-1043,1096-1122`) writes counters and a `SPEC-DELIV-…` scheduled row but no cash penalty or standing change. `settleDueCollections` (`src/farmbench/engine/marketing-contracts.ts`) is not invoked by this path. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Baseline documentation drift.** `lat.md/validity-evidence.md:11` says the shipped script is "profitable on one of the three seeds" and later that the regenerated reference is "unprofitable on all three seeds", while the committed JSON at lines 14-45 marks all three `profitable: true`. An auditor reading the doc alone would draw the wrong conclusion about the evidence (F-14).
- **Probe unavailability (F-11)** — see [stage-7-probe.md](stage-7-probe.md): no seed-1 runtime observation of the premium landing in cash.

## How to fix

- Add a seeded `specialty_programme` lifecycle driver/scenario: sign, file all documents, `sample_lot`, settle, and publish its score band beside the generic grain baseline.
- Add a counterfactual test on one fixed seed asserting terminal NAV(conforming IP sale) > NAV(same lot as generic grain), and that forged-mark/no-document settlements produce no premium.
- Make slot misses/walk-ins call the existing delivery-window standing helper and post a priced receivable/penalty so buyer standing and `settleDueCollections` are observable after a specialty sale.
- Reconcile `lat.md/validity-evidence.md:11` with the committed `docs/reference/scripted-year-baseline.json` and regenerate both together.

## Evidence

Source-verified: `markets-specialty.ts:809-820,999-1043,1051-1181`; `scoring.ts:372,477-482`; `docs/reference/scripted-year-baseline.json:14-45`; `lat.md/validity-evidence.md:11`; `lat.md/runner-scripts.md:11`; `scripted.ts` (no specialty references); `ip-identity-state-gates.test.ts:279-310`; `wave-b-premiums.test.ts:155-174`. Previous probe attempt failed — see [stage-7-probe.md](stage-7-probe.md). Wiki links: [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/runner-scripts#Scripted farm driver]].
