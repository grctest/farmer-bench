# Stage 7 — Profit

The persona can run the cash loop, but a fixed-seed year is deeply unprofitable and the credit play cannot change that. The shipped scripted driver never calls an ecosystem tool, there is no ecosystem scenario/counterfactual, and a maximum paper-carbon enrollment adds roughly $980 net — far short of the ~$56k hole on seed 1.

## What works

- All credit cash movements settle into `finance.cashCents` through balanced ledger postings: registry fee (`src/farmbench/tools/registry/advanced-systems.ts:1295-1314`), credit payment (`:1457-1473`), permanence clawback (`src/farmbench/tools/registry/programs.ts:716-742`) and land-enterprise payment/clawback (`src/farmbench/engine/land-enterprises.ts:172-188,280-296`). [[lat.md/finance#Night settlement]]
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:436-471`) computes `profitCents = terminal.total − opening.total` with both bases always present; a settled credit payment enters `terminal.total` via the `cash` bucket (`:220`). [[lat.md/scoring#NAV and outcomes]]
- A 40-acre `eco-carbon-cover` paper play on seed 1 is worth: fee −14,000¢, credits 70 × 1,800¢ = +126,000¢, display NAV 112,000¢. If the agent then cancels in the same year, `yearsHeld = 0` triggers the 2× permanence clawback of 252,000¢, for a net −140,000¢. The economics are deterministic and reconciled to the ledger.
- Validation artifacts exist for prices and fees: the calibration bands at `src/farmbench/validity/calibration-bands-late.ts:60-82` and `ecosystem_markets` in `B2_CALIBRATION_DOMAINS` (`src/farmbench/validity/calibration.ts:216-230`). [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- **Every published fixed seed loses.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable:false` on all three, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the economics need external calibration and no profitability floor is enforced. Even the maximum one-year carbon windfall (~+98,000¢ net of fee) leaves seed 1 at about −$55,365.
- **Real stewardship is not rewarded more than paper enrollment.** `verifyEcosystemCredits` issues the same 70 credits whether evidence is supplied or not (`ecosystem-markets.ts:154-174`), and the one-year evidence-mandatory helper has no caller. Therefore a careful agent and a paper-only agent earn the same cash. That is the opposite of the audit's thesis.
- **No ecosystem driver or counterfactual.** Repo-wide scan of `runner/scripted.ts`, `runner/lifecycle-drivers.ts` and `runner/scenario-library.ts` finds no ecosystem tool call; there is no `credit_response` driver, no paper-vs-steward counterfactual, and no published score band. [[lat.md/validity#Exploits, metamorphic, and counterfactual]] describes the counterfactual machinery, but it is not applied here.
- **The clawback is a trap for a naive agent.** `cancel_ecosystem_enrollment` charges 2× the full multi-year payment for a same-year exit (`ecosystem-markets.ts:343`), while the better evidence/one-year helper is unwired. An agent that tries to "do the right thing" and cancel loses an additional $2,520 with no state-derived mitigation.
- **Land enterprise NAV double-count can mask losses.** `landEnterpriseReceivableCents` (`scoring.ts:159-171,205-207`) adds the paid annual payment again to NAV, so an easement-heavy strategy can look less unprofitable in the score than in cash terms; no reconciled bridge exists (see [stage-6-nav.md](stage-6-nav.md)).
- **Runtime reproduction unavailable here.** `bun src/farmbench/cli.ts --help` and `catalog check` fail with injected `EIO reading ...` / `CouldntReadCurrentDirectory`; no live provider was invoked. Profit conclusions rest on the committed baseline and source-verified cash flows.

## How to fix

- Land F-01–F-04 first so verification is evidence-bound and one-year, then add a `credit_response` lifecycle driver in `src/farmbench/runner/lifecycle-drivers.ts` that enrolls, logs real practice evidence, verifies annually and settles; publish its score band in `docs/reference/`.
- Add a paper-vs-steward counterfactual using `compareArchivedOutcomes` (`src/farmbench/validity/counterfactual.ts`) asserting verified-and-evidenced NAV > verified-without-evidence NAV > no-credit NAV, and feed it into the V-gates.
- Rebalance fixed draw/rent/capital charges or yields (`README.md:7`, [[lat.md/validity-evidence#Baselines]]) and enforce a published profitability floor in `scripts/check-reference-year.ts`; do not paper over the gap with arbitrary constants.
- Make clawback proportional to credits actually paid and elapsed time (`ecosystem-markets.ts:325-364`, `registry/programs.ts:696-699`) and expose an `ecosystemNavCents` ↔ `computeNav` bridge so profit attribution is auditable.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `scoring.ts:220,436-471`; `ecosystem-markets.ts:154-174,325-364`; `advanced-systems.ts:1295-1314,1457-1473`; `registry/programs.ts:696-742`; `land-enterprises.ts:172-188`; `runner/scripted.ts`, `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts` (no ecosystem refs). Runtime probe unavailable (environment EIO); see folder README.
