# The custom-hire farmer — agentic readiness audit (v2)

This folder re-audits **one narrow sales lens** against the current tree: ancillary service margin, per-phase caps, late liability, standing hits and the offer gate. The persona plays a fixed-seed (`--seed 1`) 365-day season through the public dispatcher, posts a custom-work offer, books jobs within phase caps, tracks margin/late liability/standing, and settles income through `record_ancillary_income`, checking that gains, penalties and standing effects are real rather than advisory. General labour hiring, machinery repair and crop work are out of scope except where a custom-hire sale changes them.

## Scope and method

- **Docs read first:** root `README.md` plus non-test `[[lat.md/marketing-channels]]`, `[[lat.md/community-welfare#Community and welfare#Counterparty reputation]]`, `[[lat.md/machinery-labor#Machinery, labor, and stores#Contractor capacity]]`, `[[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]`, `[[lat.md/validity-evidence#Validity evidence#Baselines]]`, `[[lat.md/events-markets]]`, `[[lat.md/catalog-domains]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/tool-domains#Tool domains#Schema fallbacks]]`, `[[lat.md/agent-readiness]]`, `[[lat.md/simulation#Simulation core#Phase clock]]`. Excluded test/cache/plan/deferred docs.
- **Symbols traced to definitions and all callers** across `src/` and `tests/`: `customWorkMarginCents`, `customWorkLateLiabilityCents`, `customWorkStandingHit`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`, `customWorkRevenueCents`, `customWorkCostCents`, `phaseAncillaryCapCents`, `seasonAncillaryRemainingCents`, `post_custom_offer`, `record_ancillary_income`, `adjustReputation`, `counterpartySalePriceCents`, `visibleProfitOpportunities`, `buildSalesObservationSlices`, `ancillary_ghost` and `runSalesMechanicScenario`.
- **Runtime probe attempted, not reproducible:** one `--seed 1` dispatcher probe (with tool-registration, observation, no-offer settlement, posted-offer settlement, forage and byproduct calls) was attempted via the absolute bun path; four retries failed with `error: EIO reading ".../src/farmbench/engine/facade.ts"` and one `Input/output error`. No probe result is claimed; conclusions rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The suspected advisory-only seam is disproven: all five helper functions are live in the settlement handler and produce real ledger/cap/reputation mutations. **The single most important gap is that `record_ancillary_income` still accepts a caller-supplied `rateCents`/`units` whenever no offer has been posted, so the offer gate and engine-price authority are optional by default — and the committed `custom_hire` scenario depends on exactly that path.**

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `customHire` slice and alerts exist, but the `custom_work` opportunity stays invisible until ancillary income already exists. |
| 2. Offer gate | [stage-2-offer-gate.md](stage-2-offer-gate.md) | Posted offers are authoritative, but with no offer posted the caller still controls rate and units. |
| 3. Margin | [stage-3-margin.md](stage-3-margin.md) | Margin reaches cash, but the helper is repurposed with `rateCents:1` and costs are caller-supplied. |
| 4. Phase caps | [stage-4-phase-caps.md](stage-4-phase-caps.md) | Caps are enforced at settlement with season ceiling and dominance notices; no direct phase-remaining view. |
| 5. Late liability | [stage-5-late-liability.md](stage-5-late-liability.md) | A late job with cap exhausted returns `OK` with zero liability and zero standing hit. |
| 6. Standing | [stage-6-standing.md](stage-6-standing.md) | Reputation score moves, but the client key is not a priced counterparty and community standing is untouched. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | `record_ancillary_income` is registered and posts a balanced ledger; no offer-first schema constraint. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | `custom_hire` mechanic scenario proves +6,000 cash but uses the caller-price path and no late/standing/cap trace. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10, resolved-since-v1 list, and fix order. |

## Cross-cutting facts

- Tool registration: `post_custom_offer` (`src/farmbench/tools/registry/finance.ts:1572-1620`) and `record_ancillary_income` (`:1625-2017`) are in `financeToolEntries`; both are phase `M/A/E`, dispatched through `invokeToolCore` (`src/farmbench/runner/dispatcher.ts`), and the finance domain supports `dry_run`. [[lat.md/tool-domains#Tool domains#Registry groups]]
- Offer encoding: `custom_offer:<offerId>:<rateCents>:<units>:<licenceFlag>` in `programsState.applications` (`finance.ts:1596-1601`); settlement matches by `offerId` (`:1678-1694`) and enforces the optional licence (`:1705-1717`).
- Engine-derived authority exists **only after** a matching offer: `listedOffer?.rateCents ?? numberArg(input,'rateCents',0)` (`finance.ts:1719-1724`). Price keys are never used when an offer matches (`:1689-1693`). [[lat.md/marketing-channels]]
- Caps: `PHASE_CAP_CENTS` morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 (`src/farmbench/engine/ancillary-income.ts:22-27`); season ceiling 4,000,000 (`:34`); enforcement at `finance.ts:1772-1790` with dominance notices (`:1957-1974`). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- Settlement ledger: `cash` debit/credit plus `fuel`/`labor`/`repairs`/`contractor_expense` debits, `custom_work` credit and `losses` liability debit (`finance.ts:1871-1955`), with `cashCents` rewritten from `accountBalanceCents` (`:1950-1955`). [[lat.md/finance#Ledger]]
- Standing: `adjustReputation(working, clientId, -standingHit, ...)` (`finance.ts:1986-1995`); `COUNTERPARTY` has no neighbour key (`src/farmbench/engine/reputation.ts:18-28`) and sale pricing uses `COUNTERPARTY.elevator` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:151-155`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- Observation: sales slice `customHire` with offers, buyer standing, `capCents` and `enablingTool` (`src/farmbench/engine/observe-views.ts:764-779`), attached by `observe.ts:1249` but pruned under a 900-char budget (`observe-views.ts:213-247`).
- Baseline evidence: `docs/reference/scripted-year-baseline.json` `mechanicScenarios[custom_hire]` records `targetValueFlowCents: 6000` and `record_ancillary_income: OK`; driver at `src/farmbench/runner/scripted.ts:1198-1206`.
- Probe limitation: see F-10; four EIO-blocked retries mean no runtime envelope is reported.
