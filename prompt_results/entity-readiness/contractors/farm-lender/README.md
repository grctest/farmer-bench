# Farm lender — individual-entity audit

## Scope and verdict

One narrow entity: the `farm_lender` credit relationship in FarmBench. Not the whole finance system, not a credit-application persona, not a generic bank simulation, not whole-farm solvency. Audit prompt: `plan-prompt/contractors-17-farm-lender.md`.

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — package filing, pledges, lien payoff/release, guarantee fee, returned-payment fee, covenant waiver fee and Day-275 freeze are real ledger/state mutations with live Night callers and observable deadlines; several advertised terms (80% limit, +1 pt spread, day 1–30 window, four standing bands, guarantee rate discount) end only in a read-only status view, and three handler result codes are not registered at the dispatcher |
| Economic viability | **Not verifiable (source-only)** — no runtime probe was authorized; source shows cost posts are real but that the headline pricing/standing leverage is display-only, so no profitable or even neutral lender path is established |

Risk counts: **Critical 2, High 7, Medium 3, Low 3** (15 findings total).

## Evidence rules used

- **Source-first**: findings were formed from current `src/` before any prior audit folder was consulted. Sibling folders were not read for status or modified.
- Evidence classes: **SV** source-verified, **SV-arith** source-derived arithmetic, **CA** committed-artifact (design docs / README / CHANGELOG), **HIST** historical, **RP** runtime-probed.
- **No runtime probe was performed.** Dispatcher probes were not authorized. `bun test`, the full check chain and live providers were not run. No "runtime success" is claimed. Committed artifacts are dated design statements, not proof that today's source behaves identically.
- Where CA and SV disagree, SV governs the verdict. A helper, constant, state field or notice without a live caller is not treated as an implemented loop.
- Audit anchor recorded for any arithmetic: seed **not probed** (published profitable reference seed is 3, CA); ruleset **standard** (README default, CA); opening scenario **canonical `standard`** (`engine/state/opening-scenarios.ts:23`); horizon **365 days / 1460 ticks** (`core/calendar.ts`, CA). No seed-specific profitability is inferred.

## Design documents read (§1)

`lat.md/finance.md`, `finance-night.md`, `enterprise-economics.md`, `catalog-loaders.md`, `catalog.md`, `compliance-trade.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scheduler.md`, `scoring.md`, `providers.md`, `navigation.md`, `simulation.md`, `state-model.md`, `state-seams.md`, `engine-support.md`, `architecture.md`, `core-primitives.md`, `v6-remediation.md`, plus the current implementation map `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, and root `README.md` / `CHANGELOG.md`. Test docs, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded. Semantic search was unavailable, so `lat locate`/direct reads were used.

## Stage documents

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity, service ID and discovery | [stage-1.md](stage-1.md) | One registration each and provider-visible; stub-vs-code gap real; one tool faults on every call |
| 2 What it actually does vs. records | [stage-2.md](stage-2.md) | Liens, fees, freezes and pledges are real; limit/spread/standing are read-only |
| 3 Best time to engage | [stage-3.md](stage-3.md) | Deadlines observable; day 1–30 window has no filing consequence |
| 4 Worst time and window consequences | [stage-4.md](stage-4.md) | Breach fee and freeze real; late filing free; no-doc path bypasses everything |
| 5 Booking, lead time and capacity | [stage-5.md](stage-5.md) | Collateral values state-derived; covenant thresholds not pledge gates |
| 6 Pricing and reputation | [stage-6.md](stage-6.md) | Guarantee fee math exact and paid once; discount/bands never price anything |
| 7 Service quality and gates | [stage-7.md](stage-7.md) | Seven covenants evaluated; consent marker has no writer; cash-only WC proxy |
| 8 Cancellation, penalties and failure modes | [stage-8.md](stage-8.md) | Non-destructive paths exist but three rejection codes fault; holds clearable at will |
| 9 Interaction with fields, herds, machines, staff | [stage-9.md](stage-9.md) | No hidden biology/capacity dependency; two sale outlets miss the lien gate |
| 10 Settlement, ledger and NAV | [stage-10.md](stage-10.md) | Fees post once and survive ticks; payoff path desynchronises debt from ledger |
| 11 Standing and reputation | [stage-11.md](stage-11.md) | Bands respond to state but never move terms |
| 12 Profit and repeatability | [stage-12.md](stage-12.md) | Cost posts are real; economic value not verifiable source-only |
| 13 Invariants, guard paths and 365-day durability | [stage-13.md](stage-13.md) | Most guards hold; payoff divergence and stale-year markers survive |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — 15 ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — what was and was not verified, evidence-class audit, and the 7-gate rollup.
