# Advisor-standing farmer — agent-readiness audit

**Lens:** published advisor standing bands are a live trust signal that changes advice weighting without leaking hidden truth.

**Persona:** an AI agent running one fixed-seed (illustratively `--seed 1`) 365-day season through the public tool surface only, with no live model provider.

## Verdict: NOT READY

Current source shows a standing band is computed and published, but the weight it produces (`STANDING_WEIGHT`: good 1 / watch 1.25 / poor 1.5) is used **only** to build a qualifier sentence and to echo a numeric `appliedWeighting`. No advice line, paid-advice fidelity, price, work order, `get_field_status` outcome or cash settlement reads it. The band is also **not advisor-specific**: `standingRating` grades the farm's own cash/debt posture, while advisor trust in the docs comes from static source accuracy/bias/conflict. The engine's hidden `truth` field is not leaked by any advice or standing payload (this stage passes). Counterparty `reputationPriceMultiplier` is a genuinely live settlement signal, but it is a separate system with no link to the standing band.

## Method and evidence discipline

- **Source-first:** every claim below is derived from the current checkout's `lat.md` design docs (non-test only) and `src/` files. Prior report files in this folder were treated as historical leads only and re-verified line by line.
- **Design docs read:** all non-test `lat.md/*.md` files plus root `README.md`; emphasis on `lat.md/information-programs.md#Advice and rumours`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/engine-support.md#Advisories and evidence`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`. Excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/` (the latter two do not exist here).
- **No tests were run** (operator prohibition) and **no live model/LLM API was invoked**.
- **Fixed-seed dispatcher probe skipped** per operator instruction: runtime behavior was not re-probed. Findings rest on static file/symbol evidence and explicit live-caller chains, not on executed tool calls.
- Evidence labels: **source-verified** = read in this checkout; **doc** = cited `lat.md` guarantee; **historical** = prior report lead; **runtime-probed** = executed here (none).

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Standing contract | [01-standing-contract.md](01-standing-contract.md) | `standingRating` derives good/watch/poor from the farm's cash/debt/line, not from an advisor's behavior. |
| 2 | Advice shaping | [02-advice-shaping.md](02-advice-shaping.md) | `advisorAdvice` computes a weight but uses it only in qualifier prose. |
| 3 | Tool surface | [03-tool-surface.md](03-tool-surface.md) | `get_advice` publishes band + `appliedWeighting`; `get_standing` publishes band only; `get_info_network` publishes neither. |
| 4 | Weighting change | [04-weighting-change.md](04-weighting-change.md) | Changing the band changes only a string and an echoed number, not a line or decision. |
| 5 | Truth guard | [05-truth-guard.md](05-truth-guard.md) | No published advice/standing payload contains the hidden `truth` field — PASS. |
| 6 | Reputation link | [06-reputation-link.md](06-reputation-link.md) | `reputationPriceMultiplier` is live at sale; the standing band is not connected to it. |
| 7 | Decision | [07-decision.md](07-decision.md) | `plant_field`/`spray_field` and `get_field_status` never read advice weight. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Standing changes no cash or state through advice; display-only. |

## Findings summary

| Severity | Count | IDs |
|----------|-------|-----|
| HIGH | 1 | F1 |
| MEDIUM | 2 | F2, F3 |
| LOW | 1 | F4 |
| Passing checks | 2 | truth guard, counterparty reputation settlement |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with exact file/symbol-level fixes and the "Resolved since prior audit" subsection.
