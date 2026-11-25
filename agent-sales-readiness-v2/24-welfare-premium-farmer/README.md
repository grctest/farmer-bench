# Welfare-premium farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance — can run a full 365-day season through FarmBench's public tool surface. The persona invests in animal care to push scores above 65, stays above the minimum standard, and checks that premiums and penalties change the cash it receives. It does not audit herd breeding, feed rations or general crop work.

## Scope and method

- Grounded in the non-test `lat.md` docs, especially [[lat.md/livestock]], [[lat.md/compliance-trade]], [[lat.md/community-welfare#Animal care]], plus [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/marketing-channels]], [[lat.md/events-markets]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]] and the root `README.md`.
- Every section-4 symbol was opened in current source: `welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD`, `sellLivestockProduct`, `processorDeliveryAcceptance`, plus the published aggregators `farmMeetsWelfareStandard`, `welfareIndex`, `livestockWelfare`, `recordWelfareViolation`, `transportWelfare` and the new `processorTransportSettlement`. Callers across `src/` and `tests/`, dispatcher registration, settlement into cash/receivables/NAV/buyer standing and night wiring were traced. No live model provider was invoked.
- A fixed-seed (`--seed 1`) probe was attempted; the shared 9p mount injected `EIO reading ...` for every `bun` CLI file on every retry. No probe result is claimed. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Runtime unreproducibility is recorded as F-09.

## Verdict

**Partially ready.** The welfare band now genuinely reaches cash: `welfarePremiumMultiplier` is called by both sale handlers, the duplicate floors and curves were unified, `send_to_processing` calls `processorDeliveryAcceptance`, and the score appears in `HerdObservation`. But the canonical floor-enforcing transport helper is dead, several published welfare aggregators have no callers, care actions never report a before/after score, and auction/cull sales ignore the band entirely — so the persona cannot plan against a visible target or rely on the standard at every outlet.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Welfare score/band/multiplier in `HerdObservation`; 65/50 cutoffs and enabling hint absent. |
| 2. Care actions | [stage-2-care-actions.md](stage-2-care-actions.md) | `husbandry_task` moves care state and costs cash; before/after score unobservable. |
| 3. Premium helper | [stage-3-premium-helper.md](stage-3-premium-helper.md) | Live in two sale handlers and paid in cash; duplicated public aliases are dead. |
| 4. Penalty band | [stage-4-penalty-band.md](stage-4-penalty-band.md) | Sub-50 penalty is real on `sell_product`/processing; auction/cull channels ignore it. |
| 5. Minimum standard | [stage-5-minimum-standard.md](stage-5-minimum-standard.md) | One shared floor now enforced at delivery; farm-wide gate helper is dead. |
| 6. Processor acceptance | [stage-6-processor-acceptance.md](stage-6-processor-acceptance.md) | Gate is live on `send_to_processing`; `processorTransportSettlement` is unwired. |
| 7. Public sale | [stage-7-public-sale.md](stage-7-public-sale.md) | `sellLivestockProduct` uses engine quote and rejects caller prices; processor pickup now real. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/receivables/standing, but no welfare-attributed counterfactual artifact. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes. |

## Cross-cutting facts

- `welfarePremiumMultiplier` (`src/farmbench/engine/livestock-welfare.ts:65-81`) maps <50 to 0.90–0.999 and >65 up to +8%; `WELFARE_MINIMUM_STANDARD = 50` (`:18`), `WELFARE_PREMIUM_FLOOR = 65` (`:21`), `WELFARE_MAX_PREMIUM = 0.08` (`:24`). [[lat.md/livestock-systems]]
- Two live production callers multiply it into revenue: `src/farmbench/tools/livestock/registry-livestock-sales.ts:571-572,704-710` and `src/farmbench/tools/registry/markets.ts:1112-1115` (via `deliveryAcceptance.priceMultiplier`). Caller prices are rejected at `registry-livestock-sales.ts:132-142,214-227`.
- `processorDeliveryAcceptance` uses the same multiplier (`src/farmbench/engine/livestock-processing.ts:566-570`) and `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (`:124`); it is called at `markets.ts:1084-1111`.
- `processorTransportSettlement` (`livestock-processing.ts:595-628`), which enforces the floor on both starting welfare and journey score, has no production caller; `send_to_processing` uses a caller-declared `transport` flat multiplier (`markets.ts:1051-1072`).
- `farmMeetsWelfareStandard`, `welfareIndex`, `livestockWelfare`, `recordWelfareViolation` (`livestock-welfare.ts:240-242,259,261,251`) are published with no live callers in `src/` or `tests/`.
- `HerdObservation.welfare` (`src/farmbench/engine/observe.ts:232-237`) is populated at `src/farmbench/engine/observe-alerts.ts:1340-1367`; the 65/50 cutoffs are not published there. [[lat.md/tools#Observations]]
- `processorPickupFromSale` is now live at `registry-livestock-sales.ts:55,817-827`; night pickup misses still derive `welfareScore` from raw `healthPct` (`src/farmbench/engine/livestock.ts:595-610`).
- `docs/reference/scripted-year-baseline.json:176-208` includes `certification_welfare_sale` (seed 1, target cash 50,000 cents) but it calls `get_welfare_report` and sells a crop lot via `sell_spot`, so welfare is not priced in that scenario. [[lat.md/validity-evidence#Baselines]]

## Probe note

The fixed-seed probe was blocked by shared-mount EIO on random CLI files; no runtime result is reported. All findings rest on source-verified caller chains and the committed artifact.
