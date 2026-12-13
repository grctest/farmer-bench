# Advisor-standing farmer — audit report

Entity: published advisor standing bands are a live trust signal that changes advice
weighting without leaking hidden truth.

- Prompt: `prompts/extra-prompts/information/14-advisor-standing-farmer.md`
- Lens: standing-weighted advice is live, observable and correct without leaking truth.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1`; 365-day horizon. **Runtime not re-probed** (source-only audit
  per `prompt_results/_rerun/RULES.md`); no dispatcher probe or model provider was run.

## Overall verdict

**ready-with-findings** on the truth guard, **not-ready** on the "live trust signal" claim.

What the source actually contains:

- `standingRating` is a band over the **farm's own** cash/debt/operating-line posture
  (`engine/advisories.ts:38-51`), not an advisor's earned standing. `get_standing` returns
  that band plus counterparty reputation and community reports
  (`tools/registry/observe.ts:1413-1436`).
- `advisorAdvice` has a live caller (`get_advice` free-guidance branch,
  `tools/registry/info-advice.ts:378-390`), but `standingWeight` (1 / 1.25 / 1.5) is only
  interpolated into a sentence and returned; no advice value, source choice, error band or
  work order is weighted by it (`engine/advisories.ts:53-91`, `106-112`).
- `get_advice` explicitly reports `standingEffect: 'none'`
  (`tools/registry/info-advice.ts:340`, `744`).
- The hidden-truth guard holds for advice: `AdviceObservation` has no `truth` field
  (`engine/info-network.ts:419-432`), and the pending-advice observation projection omits
  the persisted `groundedValue` (`engine/observe.ts:3509-3524`). However the raw truth
  snapshot *is* persisted in canonical state (`engine/market-advice.ts:122`,
  `350-353`, `396-398`).
- Counterparty reputation, a separate mechanism, is a live settlement signal
  (`engine/reputation.ts#reputationPriceMultiplier` used by
  `engine/market-sale-paths.ts:621`, `engine/buyer-standing.ts:87`, `144-147`).

## Documents

| File | Stage |
|---|---|
| [01-standing-contract.md](01-standing-contract.md) | What the standing band is |
| [02-advice-shaping.md](02-advice-shaping.md) | Advice weighting |
| [03-tool-surface.md](03-tool-surface.md) | `get_advice`/`get_info_network`/`get_standing` |
| [04-weighting-change.md](04-weighting-change.md) | Does a band change the weighting |
| [05-truth-guard.md](05-truth-guard.md) | Hidden truth in published payloads |
| [06-reputation-link.md](06-reputation-link.md) | Standing vs reputation pricing |
| [07-decision.md](07-decision.md) | Does advice change a work order |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Cash/state effect |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
