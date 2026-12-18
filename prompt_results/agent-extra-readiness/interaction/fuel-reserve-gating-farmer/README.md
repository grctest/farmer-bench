# Fuel reserve gating farmer — agent-readiness audit

**Lens.** Fuel burn, tank reserve and delivery costs must gate field work and post
to the ledger rather than being display-only. Scope is the public tool surface of
one fixed-seed (`--seed 1`) 365-day season; farm home life, tillage/marketing/
livestock internals are out of scope except where fuel gating or cost changes them.

**Persona (adopted, not replayed).** An AI agent that orients with
`get_machinery_status` / `get_inventory` / `buildObservation`, quotes and orders
fuel with `refuel`, drains tanks through work orders and `end_phase`, and inspects
the ledger. This re-run is **source-verified static tracing only**: per operator
constraint, no tests were run, no fixed-seed dispatcher probe
(`createRun → createSession → invokeTool`) was executed, and no live model/LLM
provider was called. Runtime behaviour was **not re-probed**; every finding below
is derived from the current source and its live-caller chain.

**Verdict: READY-WITH-GAPS.** Burn, the 5 L reserve floor, dry-tank dispatch
refusal, delivery quoting/landing and volume-derived cost posting are all live and
observable. The central accounting seam persists: the same litres are expensed in
two accounts and `inventory` is credited twice (once at refuel, once at burn),
with no tank asset in between. Secondary gaps: the burn posts requested rather
than applied litres, the bulk tier is re-derived at consumption, the dry-fuel
pause is not surfaced by `get_work_order_resume` (and `resume_work_order` does not
re-check fuel), the contamination/quality-uplift chain has no producer or stamper,
and the observation publishes no burn forecast.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Tank, capacity, diesel stock and reserve are readable; no burn forecast. |
| 2 | Quote and delivery | [02-quote-and-delivery.md](02-quote-and-delivery.md) | `fuelDeliveryCostCents` quotes and posts the same cents; lands next morning. |
| 3 | Burn | [03-burn.md](03-burn.md) | `machineFuelBurnL` draws the real tank via `fuelBurnAgainstReserve`. |
| 4 | Reserve floor | [04-reserve-floor.md](04-reserve-floor.md) | 5 L is live in gate, burn clamp and readouts, but fixed for all tank sizes. |
| 5 | Work gating | [05-work-gating.md](05-work-gating.md) | `FUEL_EMPTY` + preflight refusal gate work; resume path does not re-check fuel. |
| 6 | Cost posting | [06-cost-posting.md](06-cost-posting.md) | Litres × delivered price, but double expense / double `inventory` credit. |
| 7 | Economy | [07-economy.md](07-economy.md) | Bulk tiers and shocks are real; discount not conserved, quality seam dead. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Observable and deterministic; no tank-to-ledger reconciliation evidence. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
(H1; M1–M5; L1–L4) with exact file/symbol fixes and a "Resolved since prior
audit" subsection.

## Evidence labels

- **source-verified** — read in this checkout, with live-caller chain named.
- **committed-artifact** — a doc/artifact in the repository (e.g. `lat.md`).
- **runtime-probed** — **none** in this run; the fixed-seed dispatcher probe was
  skipped per operator instruction. A prior report's probe claims are historical
  leads only.
- **historical** — `lat.md` / prior-report description of an intended guarantee.

The previous report in this folder was treated strictly as a historical lead; all
findings were re-derived from current source. Line numbers are from this checkout
and may differ from the prior report's.
