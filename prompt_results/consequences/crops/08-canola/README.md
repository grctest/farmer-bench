# Consequence audit — canola (`canola`, spring type)

Source-only audit of neglected, delayed, mistimed, unharvested or mis-stored canola. No runtime probe was authorized; no test, lint, typecheck, `lat check`, full check chain or provider was run.

## Overall verdict

**Partially functional.** The negative legume-credit claim is source-verified across the live quality and N surfaces, and the 0.65 final stand is wired into realised yield. Pollination, crusting, oilseed self-heating and caller-proof settlement are live. The gap is a crop-specific pod-shatter/seed-drop consequence: delayed harvest is priced only by the generic `shatterLossFactor`, with no canola-specific accumulation or alert. Economic viability is **not verifiable** source-only.

## Technical-support result

Live: `canola.json` 60 bu/ac at 1,050¢/bu, 5.5 lb/ac seed and 0.65 stand (`crop-completion.ts:888`); `fs25_boosted` sensitivity 0.5 (`bees.ts#POLLINATION_EFFECT_SENSITIVITY`); crusting and replant thresholds (`timing-curves.ts:530-535`); oilseed storage gate (`storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`); IP canola-oil programme (`specialty-contracts.ts#canola_oil`). Missing: dedicated pod-shatter mutation and alert.

## Economic result

Not verifiable source-only. Canola settles in **bushels** (1,050¢/bu, `canola.json#base_price.unit='bu'`); the 5.5 lb/ac rate and 0.65 stand enter yield through `seedPopulationForCrop` and `finalStandFraction`, not a row-crop default. Three-seed reference economics remain unprofitable but no per-enterprise margin was re-measured.

## Run identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; seeds `2`/`3` for repetition; 730 days for year-boundary; `realism_v1` only for crusting and small-seed storage seams. No dispatcher probe was authorized.

## Evidence classes

- **source-verified** — definition plus a live caller read in current `src/`.
- **committed-artifact** — reference artifacts treated as data only.
- **historical** — prior `lat.md`/audit prose used as a lead.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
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
