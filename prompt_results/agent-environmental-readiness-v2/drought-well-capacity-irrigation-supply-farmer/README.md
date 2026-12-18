# Drought well-capacity irrigation supply — agent-readiness audit

Lens: an active drought discounts well capacity and raises pumping energy, so a farm with a valid
water right can still be refused irrigation. Drought prompts in this benchmark otherwise cover
yield and pasture, not supply-side availability.

Persona: an AI agent running one fixed-seed (`--seed 1`) 365-day / four-phase season entirely
through the public tool surface, restricted to irrigated crops drawing from a domestic well under
a seeded drought, aiming to end the year profitable. Per operator constraint, no live model
provider was invoked and no test/dispatcher probe was executed; conclusions are **source-verified**
from the current checkout (plus committed-artifact evidence where noted).

**Verdict: READY-WITH-GAPS (supply side live, price side broken).**

- The active drought **event** really discounts well capacity (`wellCapacityMm`), really refuses an
  over-capacity pass with `WELL_CAPACITY_EXCEEDED` plus an enabling tool
  (`checkIrrigationFeasibility`, shared order gate), and clamped passes are disclosed and
  discharged at settlement. These were the remediation targets and they verify as live.
- The drought severity **never raises pumping energy per delivered litre**
  (`irrigationEnergyKwh` / `irrigationEnergyCostCents` take no severity), so the headline
  "raises pumping energy" half of the lens is absent.
- A multi-year **drought climate regime** (the one `get_climate` exposes) does not feed
  `droughtSeverityForState` at all: an agent can see a drought regime, absorb the 1.5× ET yield
  hit, and still have full well capacity and unchanged price because no drought *event* armed.
- No paired well/drought-vs-normal counterfactual lens exists, so the cash/NAV/yield penalty of a
  refused supply pass has no committed evidence.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Severity, discounted capacity, energy estimate and next-refusal code are all visible before an order — but the energy number is drought-blind. |
| 2 | Severity | [02-severity.md](02-severity.md) | Event-derived, not a caller label; the climate-regime drought authority is a separate seam that never reaches water. |
| 3 | Feasibility | [03-feasibility.md](03-feasibility.md) | Discounted capacity refuses with `WELL_CAPACITY_EXCEEDED`, remedies and enabling tool; clamped passes settle with a notice. |
| 4 | Energy | [04-energy.md](04-energy.md) | **Broken:** the same litre costs the same in a drought; cost is settled per delivered litre but has no drought term. |
| 5 | Profit | [05-profit.md](05-profit.md) | Yield penalty is live via ET/Ky; no paired well counterfactual measures the supply-side cash/NAV effect. |

Cross-cutting findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Design-doc basis

Read for this audit (non-test `lat.md/` docs only, plus root `README.md`):
`README.md`, `lat.md/land-water.md` (esp. `#Water rights`, `#Irrigation timing`,
`#Water operations`), `lat.md/weather.md` (esp. `#Climate regimes`, `#Seed and rate authority`,
`#Field weather`), `lat.md/crops.md` (esp. `#Yield and harvest`, `#Crop development`),
`lat.md/scoring.md` (esp. `#NAV and outcomes`, `#NAV and counterfactual evidence`),
`lat.md/architecture.md`, `lat.md/public-api.md`, `lat.md/tool-plumbing.md`,
`lat.md/simulation.md`, `lat.md/season-workflows.md`, `lat.md/environmental-systems.md`,
plus the remaining top-level `lat.md/*.md` docs for the tool/state/validity contracts.
`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read, per instruction.

## Evidence labels

- **source-verified** — read in this checkout.
- **committed-artifact** — committed `docs/` artifact read here.
- **runtime-probed** — skipped by operator constraint (no tests, no fixed-seed dispatcher probe);
  no runtime behavior was re-probed, so static file/symbol evidence only.
- **historical** — prior report in this folder, used only as a lead.
