# Consequence audit — pumpkin (`pumpkin`)

Source-only audit of late/early planting, frost before harvest, pollination failure, skipped hand-pick, warm/wet or chilled holding, and specialty-buyer refusal for pumpkin. No runtime probe was authorized; no test, lint, typecheck, `lat check`, full check chain or provider was run.

## Overall verdict

**Partially functional.** Technical support is largely live: the produce cool chain (7–14 day holding, 10–13 C / 70–75% RH window, sub-10 C chilling injury), hand-pick harvest window, strong pollination response, the `fresh_pumpkin` programme gates, and the strict contract-gate refusal all have current source callers. The gaps are crop-specific injury mechanics: no bruise/rough-handling loss symbol and no pumpkin-named frost fruit-injury grade — both reach outlets only through generic holding-loss and stand-level frost factors. Economic viability is **not verifiable** source-only.

## Technical-support result

Live: `pumpkin.json` 25,000 lb/ac at 4¢/lb, May 10–Jun 10 window, Oct 1–20 hand-pick (`catalog/data/crops/pumpkin.json`); produce profile with 168–336 h holding and 10–13 C safe window (`grain-handling.json` pumpkin profile); `produceHoldingLoss` with `chilled`/`rotted` grades (`crop-quality.ts#produceHoldingLoss`); `postharvestProduceGrade` A/B/C (`postharvest.ts#postharvestProduceGrade`); `hold_produce` conditions tool (`registry/storage.ts#hold_produce`); strong pollination at sensitivity 1, 1 hive/acre (`bees.ts#CROP_POLLINATION`); strict contract refusal for unsigned pumpkin (`market-sale-paths.ts#contractSaleRefusal`). Partial: bruise and frost fruit injury have no dedicated symbols.

## Economic result

Not verifiable source-only. The catalog price is 4 cents per **pound** (`pumpkin.json#base_price`) with a 1¢/lb `fresh_pumpkin` premium on filed evidence; whether a frosted, chilled or over-held lot clears seed, hand-labour, holding, freight and drying-equivalent costs needs a runtime probe.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; seeds `2`/`3` for repetition; 730 days for year-boundary claims; `realism_v1` only where zone/grid frost or humidity seams matter. No dispatcher probe was authorized.

## Evidence classes

- **source-verified** — definition plus a live caller read in current `src/`.
- **committed-artifact** — reference artifacts treated as data only.
- **historical** — prior `lat.md`/audit prose used as a lead.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Fully functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
