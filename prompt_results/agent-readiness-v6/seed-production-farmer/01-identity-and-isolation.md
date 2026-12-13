# Stage 1 - Identity and isolation

Persona: seed-production farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Approved SKU check | source-verified | `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` (also `src/farmbench/engine/input-market.ts`); the prompt cites `agronomy.ts#isApprovedSeedSku` | Present, but the owner is `specialty-contracts.ts`, not `agronomy.ts` (F99-05) |
| SKU gate | source-verified | `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` | Returns true when `programmeId` is undefined - fails open (F99-03) |
| Gate called at planting | source-verified | `src/farmbench/tools/registry-work-order-planting.ts` (import line 57; `seedSkuGateMet` at line ~1104-1153) | Called |
| Gate called at activation | source-verified | `src/farmbench/tools/registry-work-order-activation.ts` (line 678) | Called with `programmeIdForContract(state, contractId)` |
| Isolation distance | source-verified | `src/farmbench/engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` (50), `#isolationDistanceMet` | Published constant |
| Seed lot identity | source-verified | `src/farmbench/engine/state/foundation-seams.ts#SeedLotState` (`lotKey`, `certified`, `traitLicensed`, purity/germination) | Carried on inventory seed lots |
| Seed lot creation | source-verified | `src/farmbench/engine/input-market.ts` (seedLot at order settlement, `certified: !saved`), `src/farmbench/engine/emergency-response.ts` (`seedLot: { lotKey: id }`) | No harvest-to-seed conversion |
| Certified flag writer | source-verified | `src/farmbench/engine/input-market.ts` line 585 (`certified: !saved`) | Only the purchase path writes it
| Certified flag reader | source-verified | `src/farmbench/engine/crop-completion.ts` line 252; `src/farmbench/tools/registry-work-order-planting.ts` line 1153 | Gates planting of expired/uncertified seed

## Trace

- Public tool/action + schema: `order_input` (seed), `plant_field`/`create_work_order`, `activate_work_order`, `get_seed_population_guide`.
- Registration/availability: inputs/field_work.
- Handler: input purchase mints the seed lot; plant/activation check gates.
- Engine mutation: seed lot on order; gate refusals.
- Scheduler/Night: seed consumed once when a plant order binds.
- Persisted state/invariants: `invariants-foundation.ts` validates seed-lot booleans.
- Observation/alert: seed shortage alerts name `order_input`.
- Ledger/NAV: seed purchase posts; no seed-sale income path exists.
- Repeatability: purchased seed can be replanted.

## Gate verdict

Exposed: yes. Reachable: yes for purchased seed. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: partially functional for seed *identity* on purchased lots; the persona's own seed output is absent (see Stage 5 / F99-01).
