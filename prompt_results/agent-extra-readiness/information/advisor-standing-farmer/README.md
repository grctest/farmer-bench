# Advisor-standing farmer — audit index

Re-run of `prompts/extra-prompts/information/14-advisor-standing-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: published advisor standing bands are a live trust signal that changes advice weighting without leaking hidden truth.

**Verdict: PARTIAL — standing now weights the advice text, but it changes no decision and does not reach settlement.** The earlier finding that `advisorAdvice` ignores standing is **partially fixed**: it now derives a band and `STANDING_WEIGHT` qualifier. However `get_advice` passes only `{cashCents, fieldCount}`, so the authoritative debt/line-derived band from `get_standing` is unused, the weight alters only text, and no structured `standing`/`appliedWeighting` field is published. Reputation pricing remains a separate authority.

**Finding count: 3** (2 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and a live model provider is not authorized; no `--seed 1` standing-variation probe was executed.

## Stage documents (one per section 3 stage)

1. [01-standing-contract.md](01-standing-contract.md) — `standingRating` band derivation.
2. [02-advice-shaping.md](02-advice-shaping.md) — `advisorAdvice` weighting and truth guard.
3. [03-tool-surface.md](03-tool-surface.md) — `get_advice`, `get_info_network`, `get_standing`.
4. [04-weighting-change.md](04-weighting-change.md) — band actually changing the weighting.
5. [05-truth-guard.md](05-truth-guard.md) — hidden `truth` absent from published payloads.
6. [06-reputation-link.md](06-reputation-link.md) — standing as a priced trust signal.
7. [07-decision.md](07-decision.md) — reweighted advice changing a work order.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed standing evidence.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes, now-fixed items.

## Design docs consulted

`README.md`; `lat.md/information-programs.md` (especially `Advice and rumours`); `lat.md/community-welfare.md` (especially `Counterparty reputation`); `lat.md/tool-catalog.md`; `lat.md/marketing-channels.md` (especially `Advice-led spot decisions`); `lat.md/tools.md`; `lat.md/architecture.md`; `lat.md/public-api.md`; `lat.md/validity.md`; `lat.md/design-decisions.md`; `lat.md/cli-and-operations.md`; `lat.md/weather.md`; `lat.md/precision-agronomy.md`.
