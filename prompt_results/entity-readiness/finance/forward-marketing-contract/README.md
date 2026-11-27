# Entity readiness audit — `forward contract` (FarmBench individual-entity audit)

Source-first, read-only audit of `plan-prompt/finance-06-forward-marketing-contract.md`. Writes confined to this folder.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — signing, engine pricing, statuses, settlement and default memory are live; term readout is corn-hardcoded and the deadline wall is year-gated. |
| Economic viability | **Not verifiable (source-only)** — no dispatcher probe or fixed-seed season run. |

## Persona and evidence basis

- Fixed seed: `1` (recorded only; **no dispatcher probe run**, no `bun test`, no live provider).
- Ruleset: `standard`; opening: canonical `createRun`; horizon: 365 days / 4 phases, second-year state derived from source only.
- Persona: an agent reads terms, signs one engine-priced forward/HTA/basis/min-price contract, honours delivery and covenant gates, settles once, and tracks buyer standing after a remembered default.
- Evidence: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical (unused for status).

## Stage index

| # | Stage | File | Bottom line |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | Statuses live; readout spot is corn for every crop |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | `sign_marketing_contract` engine-priced, capacity/slot gated |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Variant settlement + 0.8 fallback live; cited symbol is specialty-only |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Delivery/collections settle; cross-year deadline blind spot |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Lien/covenant/insurance gates live |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | Default hit persisted on buyer score |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | Terms/settlement tools live; caller booleans in claim readout |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Specific, non-destructive codes |
| 9 | Profit, invariants and repeatability | `stage-09-profit-invariants-and-repeatability.md` | Ledger/NAV durable; economics not probed |

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Top findings

- **FWD-01 [Medium]** `get_contract_terms` prices every contract against the corn spot (`quotes.ts:659`), regardless of `contract.cropId`.
- **FWD-02 [Medium]** `get_contract_terms` derives `forceMajeureClaimStatus` from caller booleans (`quotes.ts:667-671`), not persisted state.
- **FWD-03 [Medium]** `namedDeadlines` skips next-year contract delivery days (`finance.ts:219-227`).
- **FWD-04 [Low]** Prompt-cited `contractSettlementCents` is a specialty-contract helper (`specialty-contracts.ts:169`), not the forward settlement authority (`marketing-contracts.ts`).

Evidence legend: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical.
