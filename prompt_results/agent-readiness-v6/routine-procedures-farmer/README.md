# Routine-procedures farmer — audit index (68)

Source-first audit of `prompts/scenario-prompts/68-routine-procedures-farmer.md`.
Runtime **not re-probed** (no tests/lint/typecheck/dispatcher/shell); claims are
**source-verified**, **committed-artifact**, or **historical**. Writes only
under `prompt_results/agent-readiness-v6/routine-procedures-farmer/`.

Run parameters: none executed (intended seed example `--seed 1`, 365-day
horizon, prompt §2). Single-mode ruleset: `README.md:13` +
`lat.md/livestock.md` (realism_v1 baseline, individual detail). No profitability
claim for any seed.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the five procedures (`dehorn`, `castrate`, `tag_id`,
  `hoof_trim`, `dental`) are live handler→engine→ledger→withdrawal→welfare/sale
  paths with state-derived skill; defects are discoverability (advertised
  action list/description omit them), dead follow-up (`followUpDueDay` has no
  reader — RP-02, confirmed), species-code split + phantom `pen_cleaning`
  alert (RP-03, confirmed in part), complication cash pre-check gap, and
  procedure-score year handling.
- **Economic viability:** **Not verifiable.** RP-01 is confirmed resolved
  (`procedureAdjustedSaleCents` live in two `registry-livestock.ts` sale
  paths), but the bounded premium (multiplier 0.97–1.03, neutral 1.00 with no
  records) versus per-head fees (600–2200c × head) and complication odds is
  not established as profitable source-only; `tag_id` has `welfareDelta 0`.

## Documents

| Stage (§3) | Doc | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Partially functional |
| 2 Skill gating | [02-skill-gating.md](02-skill-gating.md) | Partially functional |
| 3 Execution | [03-execution.md](03-execution.md) | Partially functional |
| 4 Downstream reads | [04-downstream-reads.md](04-downstream-reads.md) | Partially functional |
| 5 Vet interplay | [05-vet-interplay.md](05-vet-interplay.md) | Partially functional |
| 6 Complication costs | [06-complication-costs.md](06-complication-costs.md) | Partially functional |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Guardrail honoured: RP-01, score-only-invariant, `SKILL_TOO_LOW` enabling tool,
and caller-`skill` filtering were confirmed fixed and **not** re-reported as
open. RP-02 and RP-03 were re-confirmed at current owners (`routine-husbandry.ts`,
`registry-livestock-husbandry.ts`, `invariants-extra.ts`).
