# Entity readiness audit — Row-crop tractor (300 hp) (`row-crop-tractor-300`, equipment)

## Overall verdict

**Fully functional** — Technical support: **Fully functional (all seven gates pass on source evidence; one Medium planning-default gap is documented)**. Economic viability: **Not established — no fixed-seed dispatcher/365-day run was executed; costs are source-derived only**.

## Persona and evidence basis

Persona: AI agent running one 365-day season (`standard` ruleset, canonical opening farm, horizon 365 days / 4 phases) with this machine as the only subject. Fixed seed is not re-probed: no dispatcher run, no `bun test`, no provider call. Labels: source-verified / committed-artifact / historical (prior packs) / runtime-probed (none). Absent from the opening fleet with a 21-day lead; acquisition must be early. The 26 L/h burn and 3-day? replacement delay materially shape economics.

## Stage index

1. [Stage 1 — Identity, catalog and acquisition](stage-1-identity-catalog-acquisition.md)
2. [Stage 2 — Work enabled and compatibility](stage-2-work-enabled-compatibility.md)
3. [Stage 3 — Best and worst field conditions](stage-3-field-conditions.md)
4. [Stage 4 — Settings and calibration](stage-4-settings-calibration.md)
5. [Stage 5 — Operation, capacity and refuelling](stage-5-operation-capacity-refuelling.md)
6. [Stage 6 — Wear, service and breakdown](stage-6-wear-service-breakdown.md)
7. [Stage 7 — Repair and parts](stage-7-repair-parts.md)
8. [Stage 8 — Winter lay-up and cold start](stage-8-winter-layup-cold-start.md)
9. [Stage 9 — Interaction with the enterprise it serves](stage-9-enterprise-interaction.md)
10. [Stage 10 — Resale, auction and NAV value](stage-10-resale-auction-nav.md)
11. [Stage 11 — Failure modes and recovery](stage-11-failure-modes-recovery.md)
12. [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one registry entry per tool; provider-visible schemas; no shadow |
| Reachable | Pass | catalog/state gates; tier, delivery, service, cash, lay-up enforced |
| Executed | Pass | dispatcher → handler → engine → scheduler/Night on live callers |
| Effective | Pass | wear, fuel, loss, calibration and settlement consume persisted truth |
| Observable and recoverable | Pass | notices with registered enabling tools and specific codes |
| Settled and durable | Pass | ledger, NAV and invariants survive tick/year |
| Repeatable and economical | Technical pass; economics unmeasured | no runtime 365-day probe; F-EQ-03 planning gap |

## Top findings

- **F-EQ-01 [Low]** `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`
- **F-EQ-02 [Low]** `lat.md/machinery-labor.md` stale claim that `applyMachineOdometer` is `realism_v1`-only
- **F-EQ-03 [Medium]** Catalog travel-speed rating only reaches switch-trip math; work-plan default stays 6 kph

The advertised identity (row_crop_tractor_300, T3, 300 hp, 16,000,000¢/8,400,000¢/360,000¢, 21-day-day lead, 26 L/h, 500 L) is present in the current catalog and consumed by live handlers. Prior audit findings on the used-mint basis, cold-start inversion, travel-speed helper, service interval, planter consequence, lay-up binding, enabling tools, contractor substitute wear, alias schemas and cold-resale write are no longer reproducible on current source.
