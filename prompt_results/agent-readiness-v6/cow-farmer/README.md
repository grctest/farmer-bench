# Cow farmer (dairy / beef cattle only) — audit index

**Persona:** AI agent running dairy and/or beef cow-calf/feedlot production only, buying cattle and feed, breeding/calving, feeding/colostrums, milking/cooling if dairy, growing calves if beef, running health programmes and husbandry, handling manure, and selling milk, calves, culls or graded carcasses. No crop-for-sale, poultry or apiary enterprise.
**Verdict:** Partially functional. The calibrated dairy, breeding, ration, manure and sale seams have live callers and single-writer gates; economic viability for a cattle-only persona is not verified and runtime behavior was not re-probed.

## Evidence posture

- Source-verified by direct reads of non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider or dispatcher probe was run (no explicit operator authorization).
- Recorded persona parameters (no evidence derived from them): `--seed 1`, ruleset `standard`, `--livestock-detail herd`, default opening scenario, horizon 365 days. A 305-day lactation plus a ~60-day dry period and a ~283-day gestation both fit within one horizon (source-verified arithmetic), so the strategy is not horizon-blocked.
- Runtime: **not re-probed**. `lat.md/navigation.md` was unreadable (filesystem I/O error); see `verification.md`.

## Stage documents

1. [Orientation](stage-1-orientation.md) — herd, health, reproduction, forage, profit levers, observation.
2. [Acquisition](stage-2-acquisition.md) — `buy_livestock`, inputs, forage, pasture, housing.
3. [Reproduction](stage-3-reproduction.md) — breeding windows, gestation, colostrum, sync/embryo, cull advice.
4. [Feeding and health](stage-4-feeding-and-health.md) — TMR, reserves, health programmes, herd work, biosecurity.
5. [Milk and growth](stage-5-milk-and-growth.md) — parlor/robot gate, Wood curve, SCC/components, tank cooling, beef growth.
6. [Manure and compliance](stage-6-manure-and-compliance.md) — MMP status, application, storage, winter/setback gates, Night fees.
7. [Sale](stage-7-sale.md) — milk lots, processed products, live sale/auction/processor, shared gate parity.
8. [Profit](stage-8-profit.md) — 305-day lactation / calf-to-finish payback, invariants, terminal state.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — calibrated dairy and breeding values are consumed live, manure paths are distinct with an authoritative gate; discovery and several advisory seams remain. |
| Economic viability | Not proven for a cattle-only persona; published reference is unprofitable on seed 1 (committed artifact). |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| COW-01 | High | No persona-specific cattle-only margin; reference profitability is not cattle evidence. |
| COW-02 | Medium | `/manage_dairy` status/cool_tank/service_cooler are actions, not standalone tools; the prompt's named tools do not exist as separate registrations. |
| COW-03 | Medium | MMP and storage are separate registries with distinct states; an agent must reconcile three surfaces (`get_mmp_status`, `manage_manure`, `manage_storage`) to see one manure liability. |
