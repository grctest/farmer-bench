# Chicken farmer (layers / broilers) — audit index

**Persona:** AI agent running a layer and/or broiler enterprise only, buying chicks/pullets, housing, feeding, watering, keeping birds healthy, optionally running a hatchery and layer-lighting program, collecting eggs, and selling eggs, spent hens or meat chickens. No cows, bees, orchards or grain enterprise except purchased feed.
**Verdict:** Partially functional. Technical support for the core poultry loop is source-verified (one `manage_poultry` tool, live owner-only Night hatchery/layer passes, catalog/state-derived egg and meat pricing, shared livestock sale gate). Economic viability for this persona is **not verified** and no runtime probe was authorized.

## Evidence posture

- Source-verified by direct reads of the non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider, or fixed-seed dispatcher probe was run (no explicit operator authorization). Runtime behavior is **not re-probed**.
- Recorded persona parameters (for future evidence only): `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days. No seed-derived profitability is claimed.
- Evidence labels used below: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No claim in this pack is runtime-probed.
- One design doc, `lat.md/navigation.md`, was unreadable via filesystem `Input/output error`; see `verification.md`.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_herd_status`, `manage_poultry status`, `get_profit_levers`, `get_observation`.
2. [Acquisition](stage-2-acquisition.md) — `buy_livestock`, `order_input`, housing caps, starter reserves.
3. [Setup](stage-3-setup.md) — `manage_poultry` register/set_eggs/place/light/molt/status and Night hatchery/layer passes.
4. [Daily care](stage-4-daily-care.md) — feed/water/collect, species chores, husbandry, predation.
5. [Health and breeding](stage-5-health-and-breeding.md) — treat, vet, disease report, vaccination, withdrawal/standstill gates.
6. [Production](stage-6-production.md) — pullet timing, light/molt multipliers, shell quality, mortality, housing pressure.
7. [Harvest and sale](stage-7-harvest-and-sale.md) — egg units, `process_livestock`, receivables, all-outlet gates.
8. [Profit](stage-8-profit.md) — 365-day reconciliation, repeatability, invariants.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md) — severity-ranked findings with exact symbol fixes.
- [Verification](verification.md) — evidence classes, symbol existence checks, limits.

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — the registered tool surface, Night wiring and sale gates exist; discovery/advisory seams and horizon limits remain. |
| Economic viability | Not verified persona-wise; published reference is unprofitable on seed 1 (committed artifact, not persona evidence). |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| CHK-01 | High | `get_profit_levers` and observation advertise poultry opportunities, but no fixed-seed persona margin is published; economics are not persona-proven. |
| CHK-02 | Medium | Hatchery capacity is fixed at 500 eggs/batch (`DEFAULT_INCUBATOR_CAPACITY_EGGS`) and a 2,500-head broiler flock needs five batches; the loop is reachable but requires repeated `set_eggs` calls with an alert, not a single action. |
| CHK-03 | Medium | `manage_poultry` handler actions and `MANAGE_LIVESTOCK_ACTIONS` overlap across layers; care/sale actions are claimed by the generic livestock router, so agent discovery must bridge two tool names. |
