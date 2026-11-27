# Advisor-standing farmer — audit index

Audited: `prompts/extra-prompts/information/14-advisor-standing-farmer.md`. Lens: published advisor standing bands are a live trust signal that changes advice weighting without leaking hidden truth.

**Verdict: BROKEN for the stated lens.** `standingRating` is computed and displayed by `get_standing`, but its band never reaches `advisorAdvice`, which derives guidance solely from a cash band. The suspected seam is real in substance — `advisorAdvice` *does* have a non-test caller (`get_advice` with no sourceId), but it does not weight by standing. `reputationPriceMultiplier` is a live settlement signal, but it is driven by counterparty reputation scores, not the advisor standing band. Hidden `truth` is correctly omitted from published advice.

## Evidence legend

- **[source-verified]** — direct file/symbol read with explicit live-caller chain.
- **[runtime-probed]** — none. `bun` unavailable; no live provider authorized. No `--seed 1` standing-variation probe was executed.

## Stage documents (one per section 3 stage)

1. [01-standing-contract.md](01-standing-contract.md)
2. [02-advice-shaping.md](02-advice-shaping.md)
3. [03-tool-surface.md](03-tool-surface.md)
4. [04-weighting-change.md](04-weighting-change.md)
5. [05-truth-guard.md](05-truth-guard.md)
6. [06-reputation-link.md](06-reputation-link.md)
7. [07-decision.md](07-decision.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/information-programs.md` (Advice and rumours), `lat.md/community-welfare.md` (Counterparty reputation), plus `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/providers.md`, `lat.md/public-api.md`, `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/weather.md`, `lat.md/precision-agronomy.md`, `lat.md/marketing-channels.md`, `lat.md/cli-and-operations.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.
