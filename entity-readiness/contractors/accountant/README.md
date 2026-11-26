# Accountant contractor — individual-entity audit

## Scope and verdict

One narrow entity: the `accountant` paid specialist in FarmBench. Not the whole finance system, not a tax-strategy persona, not the lender credit model, not general consultation services. Audit prompt: `plan-prompt/contractors-13-accountant.md`.

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — booking, 20,000¢ fee, 5-night delayed reply, ledger/cash settlement, observation and invariants are real; the advertised deliverables (tax filing, §179/bonus/MACRS election, lender-bound cash-flow projection) are not produced by this provider |
| Economic viability | **Not viable as modeled (source-verified); no runtime profitability claim** — the fee buys a random suggestion label with no state-changing consumer, and the same outputs are obtainable from free state-derived tools |

Risk counts: **Critical 1, High 3, Medium 2, Low 2** (8 findings total).

## Evidence rules used

- Source-first: findings formed from current `src/` before consulting prior audits. No prior audit folder was read for status; sibling folders were not touched.
- Evidence classes: **SV** source-verified, **CA** committed-artifact (design docs / README / CHANGELOG), **SV-arith** source-derived arithmetic, **HIST** historical, **RP** runtime-probed.
- **No runtime probe was performed.** Dispatcher probes were not authorized; `bun test`, the full check chain, and live providers were not run. No "runtime success" is claimed anywhere. Committed artifacts are dated design statements, not proof of today's behavior.
- Design-intent claims are labelled CA; implementation claims are labelled SV. Where CA and SV disagree, SV governs the verdict.
- Audit context recorded: seed **not probed**; ruleset **standard** (README default, CA); opening scenario **default `createRun` opening state** (no custom scenario probed); horizon **365 days / 1460 ticks/year** (CA, `lat.md/agent-readiness.md:113`).

## Design documents read (§1)

`lat.md/providers.md`, `finance.md`, `finance-night.md`, `information-programs.md`, `compliance-trade.md`, `scheduler.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus the current implementation map `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, and root `README.md`, `CHANGELOG.md`. Test docs and `.cache/**` excluded; `plans/` and `deferred/` not used for status.

## Stage documents

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity, service ID and discovery | [stage-1.md](stage-1.md) | Registry identity real; fee/lag/topic not agent-discoverable |
| 2 What it actually does vs. records | [stage-2.md](stage-2.md) | Only a record + random suggestion/confidence; no filing/election/projection |
| 3 Best time to engage | [stage-3.md](stage-3.md) | Lag real; no freshness enforcement, no window-aware advice |
| 4 Worst time / lag consequences | [stage-4.md](stage-4.md) | 5-night arithmetic real; no backdate or caller completion-day path |
| 5 Booking, lead time, capacity | [stage-5.md](stage-5.md) | One record per call; no consultation-level idempotency |
| 6 Pricing and reputation | [stage-6.md](stage-6.md) | Fee posts once, not caller-adjustable; accuracy/bias only shape a label |
| 7 Service quality and gates | [stage-7.md](stage-7.md) | No finance downstream gate reads the reply |
| 8 Cancellation, penalties, failure modes | [stage-8.md](stage-8.md) | Specific rejections; no cancel/refund path |
| 9 Interaction with production systems | [stage-9.md](stage-9.md) | No work-order/machine/field/herd binding; correct |
| 10 Settlement, ledger and NAV | [stage-10.md](stage-10.md) | `professional_fees` debit posts once and survives tick/year |
| 11 Standing and reputation | [stage-11.md](stage-11.md) | Standing-neutral; honest no-conflict flag |
| 12 Profit and repeatability | [stage-12.md](stage-12.md) | Run-wide caps can block a second-year engagement; economic value unproven |
| 13 Invariants and 365-day durability | [stage-13.md](stage-13.md) | Guards hold; year-rollover arithmetic safe |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — what was and was not verified, command log, and evidence-class audit.
