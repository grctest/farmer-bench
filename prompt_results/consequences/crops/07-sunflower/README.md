# Consequence audit — sunflower (`sunflower`)

Source-only audit of what follows neglected, delayed, mistimed, unharvested or mis-stored sunflower. No runtime probe was authorized; no test, lint, typecheck, `lat check`, full check chain or provider was run.

## Overall verdict

**Partially functional.** Technical support is largely wired (pollination boost, frost stand failure, contract fallback in pounds, oilseed self-heating, storage-sensitive grade decay, settlement and NAV), but two crop-specific consequences are absent as live mutations: in-season Sclerotinia/head-rot settlement is gated to `dry_bean` only, and bird damage has no production loss symbol or harvest-report stamp. Economic viability is **not verifiable** source-only; the committed reference year is unprofitable on seeds 1/2/3.

## Technical-support result

Live: `// @lat: [[crops#Crop development]]` GDD/phenology path, `bees.ts#pollinationFactor` with `fs25_boosted` = 0.5, `crop-completion-harvest.ts` shatter and bee-hazard settlement, `storage-logistics.ts#siloHeatingRisk` oilseed gate, `market-system.ts` night shrink and notice, `market-sale-paths.ts#settledLotPriceCents` caller-proof pricing, `elevator.ts#buildSettlementTicket`. Missing: sunflower in-season Sclerotinia branch and any bird-damage quantity/grade effect.

## Economic result

Not verifiable source-only. Catalog price is 25 cents per **pound** (`sunflower.json#base_price`) and the harvest path prices `crop.base_price.amount_cents` per lot unit, so no bushel conversion is applied; whether a 2,200 lb/ac lot clears costs after seed, N, hive, fuel and drying debits needs a runtime probe.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; seeds `2` and `3` are the repeat identity; 730 days is used only for year-boundary claims; `realism_v1` only for pollination/head-rot weather seams. No dispatcher probe was authorized.

## Evidence classes

- **source-verified** — definition and a live caller were read in current `src/`.
- **committed-artifact** — fixed-seed reference artifacts (`docs/reference/`) read as historical data only.
- **historical** — prior `lat.md` prose and prior audits, used as leads only.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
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
