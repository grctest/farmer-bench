# Information-roi farmer — agent-readiness audit

**Lens:** paid information changes a real decision and settlement outcome in a fixed-seed A/B.
**Persona:** an AI agent running a full 365-day season through the public tool surface, no live model provider.

## Verdict: WORKS FOR DECISIONS, UNPROVEN FOR ROI

The four purchase tools named by the prompt are registered, routed, phase-`*`, and post real ledger debits. Static source tracing finds three live chains where a purchase reaches a decision that settles:

1. `buy_sensor` → `schedule_irrigation` irrigation depth (`sensorIrrigationAdvice`);
2. `scout_field_visit` → `sprayThresholdBlock` spray admissibility (`treatment`);
3. paid `get_advice` price signal → `sell_spot` quote, capped at 100 bps.

But there is **no committed fixed-seed paid-vs-unpaid A/B** that diffs cash, NAV and lot choice, and the strip-trial winner written to `state.stripTrials[].varietyId` has **no settlement consumer**. Paid information therefore demonstrably changes *decisions* but its *return* is not measured by this benchmark.

## Evidence labels

- **source-verified** — read in this checkout; every claim carries a file/symbol pair and, where relevant, its live caller.
- **committed-artifact** — read from committed docs/artifacts (`lat.md`, `docs/reference/...`).
- **historical** — the prior report in this folder, treated only as a lead.
- **runtime-probed** — none. Per operator constraint the fixed-seed dispatcher A/B was **not re-probed**, and no tests were run. All findings rest on static file/symbol evidence; where a runtime delta would be needed (stage 7/8) it is called out explicitly as unmeasured.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Subscription/advice pricing is in the status view; sensor/scout/trial pricing is behind `get_value_of_information`. |
| 2 | Descriptive vs real | [02-descriptive-vs-real.md](02-descriptive-vs-real.md) | `get_value_of_information` is a pure read; the four real purchases are in `infoEconomyToolEntries`. |
| 3 | Purchase exposures | [03-purchase-exposures.md](03-purchase-exposures.md) | All four tools are registered, phase-`*`, and post real cash debits. |
| 4 | Information output | [04-information-output.md](04-information-output.md) | `scoutingObservation` reaches the spray gate, but a free field walk satisfies the same gate. |
| 5 | Trial output | [05-trial-output.md](05-trial-output.md) | Estimate and winner persist and are readable; no tool consumes the winner at settlement. |
| 6 | Decision chain | [06-decision-chain.md](06-decision-chain.md) | Static chains exist for irrigation depth, spray admissibility and a ≤1% spot-sale quote. |
| 7 | Settlement diff | [07-settlement-diff.md](07-settlement-diff.md) | These decisions reach cash/NAV mechanically; sign and size of ROI are unmeasured. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed paid-vs-unpaid A/B; only a proxy lens. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact fixes and **Resolved since prior audit**.

## Doc/source basis

Primary docs: `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/precision-agronomy.md#Strip trials` and `#Scouting`, `lat.md/information-programs.md#Sensors and subscriptions`, plus `lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/providers.md`, `lat.md/runner-internals.md`, `lat.md/simulation.md` and root `README.md`.
