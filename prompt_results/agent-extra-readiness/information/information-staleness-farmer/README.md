# Information-staleness farmer — agent-readiness audit

**Lens:** stale advice and imagery are flagged *before* expiry, with an enabling tool that refreshes them.
**Persona:** an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool surface.
**Method:** source-verified static audit of the current checkout. Per operator constraint, **no tests were run and no fixed-seed dispatcher probe was executed**; runtime behavior was not re-probed. Every claim below is anchored to a file/symbol pair and, where relevant, its live-caller chain.

**Verdict: READY-WITH-GAPS.** The core mechanic is live, observable and correct: both advice and imagery use one 365-day date algebra (`info-state.ts`), expiry is consulted *before* a record is used by real settlement gates (`applyImageryPrescription`, `activeAdviceReads` frost gate, `adviceSaleDecision`, `buy_machine`), and both alert families name callable refresh tools (`order_imagery`, `get_advice`) that are registered and provider-visible. The suspected dead/advisory seam ("alerts name no enabling tool" / "`infoNotExpired` consulted only after expiry") is **not present** in this checkout. Seven residual findings remain (2 medium, 5 low), all inherited from or adjacent to the prior audit; none were resolved in this checkout.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation and status reads surface dated records, expiry and enabling refresh tools; advice alerts are capped at 8 of 16. |
| 2 | Dating primitives | [02-dating-primitives.md](02-dating-primitives.md) | `addInfoDays`/`compareInfoDates` wrap correctly across 365 days; `offsetInfoDays` has one display-only caller. |
| 3 | Expiry check | [03-expiry-check.md](03-expiry-check.md) | `infoNotExpired` is consulted live, before use, by imagery, advice, sensors, subscriptions and consultations. |
| 4 | Pre-expiry imagery alerts | [04-pre-expiry-imagery-alerts.md](04-pre-expiry-imagery-alerts.md) | `imageryAlerts` fires at ≤2 days and after expiry and names `order_imagery`, but has no deadline row. |
| 5 | Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | `order_imagery`, `get_advice`, `apply_imagery_prescription`, `get_imagery_status` are registered and resolvable. |
| 6 | Advice and imagery | [06-advice-and-imagery.md](06-advice-and-imagery.md) | Same clock basis and 2-day warning, different freshness spans (advice 3 days vs 7/14-day revisit); dual clocks on delivered signals. |
| 7 | Decision effect | [07-decision-effect.md](07-decision-effect.md) | Refreshing genuinely changes VRI settlement, harvest/work-order gates and sale quotes. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic, but no committed fixed-seed staleness counterfactual; mechanic proven live in code, not by artifact. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact symbol-level fixes.

## Evidence labels

- **source-verified** — read directly in this checkout (all findings).
- **committed-doc** — cited `lat.md` contract.
- **runtime-probed** — none (fixed-seed probe skipped per operator).
- **historical** — prior report in this folder, treated as a lead only.

## Design-doc basis

Read per the prompt: `lat.md/information-programs.md#Information dating`, `lat.md/crops.md#Precision imagery and decision support`, plus the other non-test `lat.md` docs and root `README.md`. Plans/, deferred/, `lat.md/tests/**` and `lat.md/.cache/**` were not read.
