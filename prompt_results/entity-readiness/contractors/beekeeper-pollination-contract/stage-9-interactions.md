# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Fully functional for scope isolation.** The contract touches only apiary and field state; no work order, machine, or staff capacity is bound, and spray-hive hazard is enforced through the existing yield path.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Colonies move onto target field; pollination-sensitive crop yield responds | source-verified | Seam write (`registry-apiary-contracts.ts:297-311`); flowering gate (`bees.ts:1328-1339`); crop factor (`agronomy.ts:722-733`) — note response is negative/absent for rented hives (BP-02) | PASS (touch) / see BP-02 |
| No work order bound | source-verified | `accept_contract` creates no `workOrders` entry (`registry-apiary-contracts.ts:284-323`) | PASS |
| No machine or staff capacity bound | source-verified | No capacityResources/operator read in handler; apiary system uses no machine (`bees.ts:738-1520`) | PASS |
| Spraying blooming field beside rented hives checked | source-verified | `beeHazardYieldFactor` (`crop-completion.ts:1090-1106`); `beekeeperFallout` (`apiary-quality.ts:859-876`); drift path (`bees.ts:872-930`) | PASS |
| Apiary quality gates don't conflict with rental | source-verified | Stand-plan gate is for manual moves only (`registry-apiary-upkeep.ts:124-149`); contract seam write bypasses it | PASS |
| No hidden state blocks a correct accept | source-verified | Handler has no prerequisite beyond living colonies + catalog (`registry-apiary-contracts.ts:199-283`) | PASS |

## Full trace

- **Public tool/action + exact schema.** `accept_contract`; schema stage 5.
- **Registration/availability predicate.** Stage 1; no `prerequisite` on `manage_bees`.
- **Handler.** `registry-apiary-contracts.ts:228-324` — field/crop only.
- **Engine mutation.** `apiaryContracts` + `apiarySeams`; no `workOrders`, `machinery`, `labor`, or `scheduled` writes.
- **Scheduler/Night caller.** Apiary system (`systems.ts:188`), agronomy system (`agronomy.ts`), scheduler unrelated to contracts.
- **Persisted state + invariants.** `assertApiaryContracts` (`invariants-livestock.ts:415-494`); apiary seam bounded (`upsertApiarySeam` slices to 40 at `registry-apiary-upkeep.ts:112`, though accept path does not apply the slice — see note).
- **Observation/alert.** `BEEKEEPER_FALLOUT` notice (`bees.ts:1494-1509`); apiary alerts (`bees.ts:618-725`).
- **Ledger/NAV settlement.** Stage 10.
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- No stage-specific finding. Cross-stage BP-02 (no positive yield credit) and BP-06 (coverage not sized) apply.
