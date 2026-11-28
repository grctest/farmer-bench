# Entity readiness audit — flower cooler (`flower_cooler`)

## Overall verdict

**Not functional.** Technical support: **Not functional** — the asset kind, a bunch-capacity field, a cooler structure, a nightly bunch-decay caller tied to cooler setpoints and an enabling-tool gate do not exist in current source. Economic viability: **Not verifiable** — there is no construction/operating/resale loop to reconcile and no runtime season was executed.

The audited question is whether ONE flower-cooler asset is simulated end to end: identity/cost, bunch capacity, temperature/RH setpoints, nightly decay to florist grade and price, operating cost, NAV/resale, and enabling-tool behavior. Current source implements `hold_flowers` as a per-lot metadata write and a separate `advanceFlowerQuality` nightly decay, but there is no cooler asset that can be built, filled to capacity, failed, repaired, weather-damaged or gated on a sale. The prompt directs these to be recorded as Critical/High; source verification confirms them.

## Persona and evidence basis

Fixed seed/ruleset/scenario/horizon are recorded for context only: seed `'farmbench'` is the default Night seed; ruleset `standard`; opening scenario has `cut_flowers`/`sunflower_flowers` lots and a florist market channel but no cooler; horizon 365 days / four phases. No fixed-seed cooler run was possible because the asset does not exist. **No dispatcher probe, `bun test`, live provider or check chain was run** (no authorization). All current claims are **source-verified**; prior packs **historical/committed-artifact**; nothing **runtime-probed**.

## Stage index

1. [01 Identity/catalog/discovery](stage-1-identity-catalog-discovery.md) · 2. [02 Construction cash/lead/placement](stage-2-construction-cash-lead-placement.md) · 3. [03 Bunch capacity/entry gate](stage-3-bunch-capacity-entry-gate.md) · 4. [04 Holding temperature/RH](stage-4-holding-temperature-humidity.md) · 5. [05 Nightly decay/grade/spoilage](stage-5-nightly-decay-grade-spoilage.md) · 6. [06 Decay-to-price](stage-6-decay-to-price.md) · 07. [07 Inspection/failure/repair/weather](stage-7-inspection-failure-repair-weather.md) · 8. [08 Enabling tool](stage-8-enabling-tool.md) · 9. [09 Operating cost/labour](stage-9-operating-cost-labour.md) · 10. [10 Observation/recovery](stage-10-observation-recovery.md) · 11. [11 Resale/NAV](stage-11-resale-nav.md) · 12. [12 Failure modes/recovery](stage-12-failure-recovery.md) · 13. [13 Profit/invariants/repeatability](stage-13-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Fail | No `flower_cooler` kind/tool/structure |
| Reachable | Fail | Nothing for an agent to arrive at |
| Executed | Fail | `hold_flowers` is a lot metadata write; no cooler mutation |
| Effective | Fail | No cooler state for decay to consume |
| Observable/recoverable | Fail | No cooler view; no capacity/failed/warm rejection |
| Settled/durable | Fail | No build cost, operating cost or NAV bucket |
| Repeatable/economical | Not verifiable | No loop to repeat |

## Ranked findings

- **F-C1 [Critical]** no `flower_cooler` kind, structure or bunch-capacity field
- **F-C2 [High]** no bunch-capacity entry gate or over-capacity rejection
- **F-C3 [High]** cooler is not an enabling tool (no sale/grade gate)
- **F-C4 [High]** no construction cost, operating cost, NAV or resale path
- **F-C5 [Medium]** setpoints are per-lot metadata, not a cooler asset with failure/weather path
- **F-C6 [Medium]** economic viability not established

**Now-fixed items: none.** `flower_cooler` appears nowhere in `src/farmbench` on direct search. Confirmed-positive (not a fix): `hold_flowers` derives temperature/RH from the catalog grain-handling profile and ignores caller `holdingTempC`/`holdingRhPct`/`grade`/`priceCents` (anti-forgery).
