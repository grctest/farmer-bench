# Findings and fixes — delivery enforcement farmer

Severity-ranked findings from a source-verified audit of the delivery-required spot-sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. A fixed-seed (`--seed 1`) dispatcher probe executed successfully in this session (the shared mount is documented as intermittently EIO, so results are cross-checked against source and the committed baseline; see F-07). No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Delivery enforcement defaults off and has no run-level switch: the `DELIVERY_REQUIRED` branch is unreachable in every plain run. | 2, 3, 6 |
| F-02 | **High** | Enforcement setting, buyer delivery requirement and the spot/delivery sale path are absent from observation and the provider hint. | 1, 7 |
| F-03 | Medium-High | Caller can disable enforcement (`enforceDelivery:false`) and `scheduleHaul` is a silent no-op when enforcement is off. | 2, 3, 6 |
| F-04 | Medium | `settle_elevator` no-lot branch is a caller-priced, no-ledger no-op that looks like a settlement. | 5 |
| F-05 | Medium | Delivery-miss buyer standing is written to a store the enforced sale never prices from; standing/NAV effect is cosmetic. | 5, 7, 8 |
| F-06 | Medium | `state.elevator.tickets` has no production writer; its queue notice and all extended-system opt-in flags are dead. | 2 |
| F-07 | Info | Runtime probe limitation: mount is intermittently EIO / unreproducible; probe executed here with recorded real outcomes. | all |
| F-08 | Info (works) | Verified-working mechanics: gate, booking, haul, cash settlement, grade math, caller-price rejection, profitable baseline. | all |
| F-09 | Medium | No delivery-enforced 365-day counterfactual, no delivery NAV bucket; profitable baseline never exercises the seam. | 8 |

---

## F-01 — High — enforcement defaults off with no run-level switch

- **Evidence:** `deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled:54-81`) is a pure predicate with no stored flag; default run seeds `configId: 'standard'` (`src/farmbench/engine/scenario.ts:435`), `state.elevator` is typed optional (`state/types.ts:396`) but never written in production, and no extended flag is seeded. Its only caller is `sell_spot` (`src/farmbench/tools/registry/markets.ts:218-226`). Seed-1 probe A: `configId=standard enforceDefault=false elevator=undefined`.
- **Effect:** a default agent's `sell_spot` skips the `enforceDelivery` guards at `registry/markets.ts:270,484,617` and settles direct; the DELIVERY_REQUIRED and DELIVERY_DEFERRED branches are never evaluated. The persona's two-run experiment cannot be run as described.
- **Fix:** add a stored run-level setting seeded from a `--delivery-enforcement` CLI flag and a delivery config id in `createInitialState` (`scenario.ts:433-449`); have `deliveryEnforcementEnabled` read it, make it observable (F-02), and use it in the scripted driver. [[lat.md/events-markets#Markets and prices]]

## F-02 — High — enforcement and delivery sale path are not observable

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:1208-1222`) publishes opportunities/deadlines/notices with `enablingTool` (`:307-320`) but no delivery-enforcement or buyer-delivery field. `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-70`) has `direct_sale`/`specialty_sale` but no `sell_spot`, `schedule_delivery`, `haul_load` or `settle_elevator`. The provider hint lists `sell_spot: ['crop','lotId','qty','scheduleHaul']` and omits `enforceDelivery` (`src/farmbench/providers/prompt.ts:98,123`), though the schema exposes it (`input-schema-fallbacks.json`, `tools.sell_spot`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent cannot tell whether enforcement is on, which buyer requires delivery, or that the enabling `enforceDelivery`/logistics chain exists; it will never discover the gate.
- **Fix:** publish `deliveryEnforcementEnabled`, `buyerDeliveryRequirements` and `elevatorLots` in `buildObservation`; add spot/delivery entries with `enablingTool` chains to `PROFIT_OPPORTUNITIES`; extend the prompt cheat-sheet arguments. [[lat.md/tool-catalog#Markets and logistics]]

## F-03 — Medium-High — caller bypass and silent `scheduleHaul` no-op

- **Evidence:** `override === false` returns false unconditionally (`market-system.ts:59`); `scheduleHaul`/`truckId` is read only inside the enforcement block (`registry/markets.ts:270-288`), so with enforcement off it is ignored. The committed driver passes `scheduleHaul: true` with no `enforceDelivery` (`src/farmbench/runner/scripted.ts:604-609`) and still settles direct (F-01).
- **Effect:** an agent can force direct settlement even under a future run mandate, and the `scheduleHaul` argument falsely implies a haul occurred.
- **Fix:** make the override escalate-only (`true` enables, `false` cannot disable); either honour `scheduleHaul` unconditionally or return `NO_DELIVERY_ENFORCEMENT` when it is supplied with enforcement off.

## F-04 — Medium — no-lot `settle_elevator` is a caller-priced no-op

- **Evidence:** `logistics.ts:566-577` returns `{ settlementCents: quantityBu*priceCentsPerBu - discounts, calculator: true }` and returns the input state unchanged when `lotId` is absent. Probe F: `priceCentsPerBu=999999 → settlementCents=9999990, calculator:true`, cash/ledger unchanged. The real-lot path ignores that caller price (`:619-626`) and settles through `sellSpotLot` (`:858-869`).
- **Effect:** an agent can read a fabricated settlement number and believe cash posted when no ledger entry exists.
- **Fix:** remove the no-lot calculator branch, or flag it `advisory: true, noLedgerEntry: true` and return a validation rejection for settlement-shaped calls without a lot.

## F-05 — Medium — buyer standing and NAV effect are cosmetic

- **Evidence:** `applyDeliveryWindowMisses` writes `extendedSystems.marketSalePaths.counterpartyStanding` (`market-system.ts:568-635`) and `sell_spot` adjusts the same store on a missed window (`registry/markets.ts:610-653`), but quote pricing reads `state.reputation` via `getReputationScore` (`reputation.ts:95-100`) in `counterpartySalePriceCents` (`market-system.ts:824-832`). Probe E clean enforced sale shows no `buyerStanding` field. `deferredSaleClawbackCents`/`terminalNavAssessment` (`scoring.ts:801-818,875-898`) apply only to deferred receivables, which spot sales never create.
- **Effect:** a full season of on-time or missed delivery does not change the enforced sale's price, cash or NAV; the standing mechanic is decoupled from the seam. [[lat.md/agent-readiness]]
- **Fix:** make `counterpartySalePriceCents` consume `counterpartyStanding` (or have `applyDeliveryWindowMisses` call `adjustReputation`); always emit `buyerStanding` in enforced result data, and add a standing-linked price/NAV term in scoring.

## F-06 — Medium — dead opt-in predicates and elevator queue notice

- **Evidence:** `state.elevator` is only read at `market-system.ts:60,329` (and assigned in `tests/unit/engine/physical-delivery-hauling.test.ts:62-68`); the `ELEVATOR_QUEUE` notice (`:329-344`) can never fire. The five extended-system flags at `market-system.ts:63-79` have no production writer.
- **Effect:** the documented "carrying an elevator queue state" opt-in path is unreachable; the notice is dead code that misleads readers of [[lat.md/events-markets#Markets and prices]].
- **Fix:** increment `state.elevator.tickets` in `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:16-79`) so both the gate predicate and the queue notice become live, or delete the dead predicates and document a single canonical flag.

## F-07 — Info — runtime probe limitation (executed here; EIO unreproducibility documented)

- **Evidence:** the brief documents that `bun` fails with `EIO reading .../src/farmbench/core/rng.ts` and the 9p mount intermittently returns `Input/output error`, so fixed-seed probes are not reliably reproducible across environments. In this session the local Bun binary (`node_modules/.bin/bun`, v1.3.14) **did** execute the probe; all outcomes in this folder are verbatim observations, not fabrications, and are cross-checked against source and `docs/reference/scripted-year-baseline.json`.
- **Effect:** results are reproducible here but should be treated as environment-dependent; no live model provider was used.
- **Fix:** for CI, run the probe on a stable filesystem and commit the resulting seed-1 artifact; keep the stage-doc source citations as the primary evidence so a future EIO environment does not erase the audit trail. [[lat.md/validity-evidence#Baselines]]

## F-08 — Info (verified working, no fix required)

- Probe-verified: `configId=standard enforceDefault=false elevator=undefined` (A); default `sell_spot` `OK`, cash +4,987, no buyer/delivered metadata (B); caller `priceCents` → `INVALID_SALE`, cash 0 (C); enforced undelivered → `DELIVERY_REQUIRED`, cash 0 (D); enforced delivered → `OK`, `buyer=spot_elevator`, `deliveredLotId=L-P3`, `eff=500`, `revenue=5000`, `friction=13` (E).
- Source-verified live callers: `schedule_delivery` booking + `SLOT_FULL` (`logistics.ts:479-550`); `haul_load` `SLOT_REQUIRED` guard, booking consumption, freight ledger (`logistics.ts:345-437`); `applyHaulWorkOrder` elevator lot (`crop-haul.ts:16-79`) via `crop-completion.ts:1351-1353`/`crop-operations.ts:1007-1009`; `sellSpotLot` cash ledger (`markets.ts:376-501`); grade/drying/shrink/mycotoxin math (`registry/markets.ts:341-480`); `recordSaleReputation` (`reputation.ts:154-161`); committed profitable 365-day baseline (`docs/reference/scripted-year-baseline.json`). [[lat.md/marketing-channels#Elevator and freight]]

## F-09 — Medium — no enforced-year counterfactual or delivery NAV bucket

- **Evidence:** the committed `docs/reference/scripted-year-baseline.json` (seeds 1/2/3 profitable, one harvested lot) is produced by a driver that never enables enforcement (`scripted.ts:604-609`); no second enforced-year artifact exists. Scoring exposes no delivery bucket, and delivery costs are cash debits only (`logistics.ts:421-437`, `crop-haul.ts:31-42`). [[lat.md/validity-evidence#Baselines]]
- **Effect:** even a perfectly executed delivery-enforced season cannot be shown to change NAV or score relative to direct sale; the persona's profit question is unanswerable.
- **Fix:** add a `--delivery-enforcement` driver and commit a seed-1 enforced-year baseline with cash/receivable/NAV/standing deltas; extend `scripts/check-reference-year.ts` and the V-gates to verify both bases and add a `delivery_fulfilment` score bucket. [[lat.md/validity#Publication gates]]

## Recommended fix order

1. **F-01, F-02** — introduce the stored run-level flag and expose it (plus the delivery sale path) through observation and the prompt, so the branch is reachable and discoverable.
2. **F-03** — close the caller bypass and make `scheduleHaul` explicit so the gate cannot be silently defeated or faked.
3. **F-04, F-06** — remove or label the no-op calculator and retire/write the dead opt-in predicates and queue notice so the seam has one honest state representation.
4. **F-05** — unify buyer standing with quote pricing so a delivery miss has a real cash/price consequence.
5. **F-09** — add the enforced-year counterfactual, NAV bucket and validity checks; re-run the seed-1 probe on a stable filesystem (F-07) and verify an enforced agent matches or beats direct sale.
