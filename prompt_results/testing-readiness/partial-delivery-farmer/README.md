# Partial-delivery farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/19-partial-delivery-farmer.md` (§1–§5 → §6 deliverables). The conservation-of-value agent attempts fractional head/quantity deliveries and a sale to a blacklisted buyer. A typed rejection or blacklist refusal before any quote is the pass; a fractional mint or a quoted blacklisted sale is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/livestock-systems.md#Movement, processing, and reportables`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/finance.md#Ledger`, `lat.md/invariants.md#Livestock and community`, and `lat.md/error-model.md#Validation boundaries`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | Fractional head removal | `removeHeadAndValue` rejects non-integer requests [RP]; over-request capped | RP + SV | guarded |
| 2 | Value conservation | `removed + remaining === starting` enforced at handler boundary [RP] | RP + SV | guarded |
| 3 | Blacklist before quote | `buyerStandingBlock` precedes `reputationPriceMultiplier` in priced outlets | SV | guarded |
| 4 | Single standing accessor | Priced outlets converge on `getBuyerStanding`; the prompt's cited symbol does not exist | SV | partially guarded |
| 5 | Session recovery | Rejections return unchanged state; ledger/invariants run at boundaries | SV | guarded |

## Summary

Conservation and refusal hold: fractional head is rejected [RP], an integer write-down conserves value exactly [RP], and blacklist checks precede pricing in every priced outlet reviewed. The material finding is a stale prompt citation — `reputation.ts#buyerStanding` does not exist; the priced-sale authority is `buyer-standing.ts#getBuyerStanding`, while a same-named honey-band helper lives in `apiary-quality.ts`. The 'neutral compliance weight' expectation is also stale: `REGULATOR_COMPLIANCE_WEIGHT = 0.25` folds regulator standing into buyer prices downward only, as documented.

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| PD-1 | Medium | SV | The prompt cites a standing helper that does not exist in current `reputation.ts` |
| PD-2 | Low | SV | `REGULATOR_COMPLIANCE_WEIGHT = 0.25` deliberately folds regulator standing into buyer prices |
| PD-3 | Design | SV | Several standing-related helpers exist across modules; only priced outlets converge on `getBuyerStanding` |

## Now fixed / resolved since the prior report

No prior finding was resolved: the stale citation, 0.25 weight and convention-only accessor all persist in current source (source-verified on re-run). Separately, a related livestock-sale fix is recorded in the `withdrawal-subset-farmer` folder (committed-artifact `b22a8a34`); it does not change these standing findings.

## Files in this folder

- `fractional-head.md` — fractional head rejection.
- `value-conservation.md` — removed + remaining equals starting.
- `blacklist-before-quote.md` — blacklist refusal ordering.
- `single-accessor.md` — standing accessor convergence.
- `session-recovery.md` — rejection recoverability and invariants.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
