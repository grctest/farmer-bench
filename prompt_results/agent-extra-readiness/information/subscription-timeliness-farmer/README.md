# Audit — The subscription-timeliness farmer

**Lens:** subscriptions buy real fidelity and timeliness, not just better-looking metadata.
**Target:** current FarmBench source at `/workspace/farmer-bench`.
**Method:** source-first, live-caller-chain tracing. Every finding cites a `file/symbol` pair plus its live caller chain.

> **Runtime probe note.** Per operator instruction, no tests and no fixed-seed `--seed 1` dispatcher probe were run. Runtime behavior was **not re-probed**; all verdicts rest on static file/symbol evidence (registry assembly, handler bodies, engine consumers and the night settlement path). Where a stage would normally need a probe, the static chain is stated explicitly.

## Persona

An AI agent playing a full 365-day season through the public tool surface, subscribing, paying the visit cost, then comparing reading noise, lag and delivered values before and after subscription. Improved metadata alone is never accepted as proof that a reading changed. Scope guardrails: farm home life and succession are out of scope; owned sensors and professional consultations are audited only where a subscription's fidelity/timeliness directly changes them.

## Documented contract (read from the docs first)

- `lat.md/information-programs.md#Sensors and subscriptions` — the authoritative subscription contract: closed `SUBSCRIPTION_CATALOG` (18,000–60,000¢, 365-day prepaid, multipliers 0.55–0.65); `subscriptionNoiseMultiplier` and `sensorNoiseMultiplier` multiply with a 0.15 floor; `advisedVisitCostCents` waives a covered source's fee; `advisedLagDays` takes the largest covered lag reduction; `adviceSubscriptionMultiplier` grants fidelity only to subscriptions covering that source id; `hasActiveSubscription` prevents duplicates; the `buildObservation` `info` slice labels its combined multiplier as an advisory projection with `settlementInput: false`.
- `lat.md/lat.md`, `lat.md/architecture.md`, `lat.md/simulation.md` — four phases/day, 1,460 ticks/year, single canonical system order, immutable state, engine/runner/tool separation.
- `lat.md/tools.md`, `lat.md/tool-catalog.md` — tool registry, dispatcher, observation surface, enabling-tool integrity.
- `lat.md/scheduler.md`, `lat.md/providers.md` — work-order gates that consume delivered signals, and the provider observation window.
- `lat.md/precision-agronomy.md` — scouting noise and the soil-test seam.
- `lat.md/error-model.md`, `lat.md/invariants.md` — typed result codes and `assertSubscriptions` (forged-subscription guard).
- `README.md` — one engine, deterministic replay, NAV-based scoring.

## Stage documents

1. [01-orientation.md](01-orientation.md) — `buildObservation` and info reads surface subscriptions + enabling tool.
2. [02-tool-exposure.md](02-tool-exposure.md) — `subscribe` registered, routed, callable on a fixed-seed run.
3. [03-fidelity-effect.md](03-fidelity-effect.md) — `subscriptionNoiseMultiplier` chain into real readings.
4. [04-timeliness.md](04-timeliness.md) — `advisedLagDays` / `advisedVisitCostCents` paid-for reduction.
5. [05-reading-delivery.md](05-reading-delivery.md) — does the subscribed reading change value, not just metadata?
6. [06-cost-settlement.md](06-cost-settlement.md) — visit cost is a real cash debit; subscription prepayment.
7. [07-decision-effect.md](07-decision-effect.md) — fresher/tighter reading changes a work order or settled outcome.
8. [08-evidence-settlement.md](08-evidence-settlement.md) — observable 365-day evidence that paid fidelity/timeliness landed.

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Severity counts: **1 MEDIUM, 3 LOW, 1 INFO**.

**Suspected cosmetic seam — NOT confirmed.** Subscriptions genuinely change the noise scale, the delivery day and the fee charged, and those reach persisted readings and bounded decisions (price-signal sale cap and storm/heat work-order gate). The real gap is the weather-topic signal staging asymmetry (F1) plus disclosure/accounting nits.
