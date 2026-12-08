# Forward-floor farmer — audit

Testing prompt: `prompts/testing_prompts/32-forward-floor-farmer.md`.
Output dir: `prompt_results/testing-readiness/forward-floor-farmer/`.

## Verdict

**Partially functional.** Out-of-band floors and basis are clamped to the
engine band and echoed when the contract type consumes them, and re-signing
with a defaulted buyer is blocked by the blacklist. But the buyer-default
haircut path is unreachable from normal play: nothing in `src/farmbench` writes
the `buyer_default:<contractId>` marker that the settlement reads, so the
permanent haircut never applies. A stale prompt reference and a silent-argument
gap are also recorded.

- Technical result: the band clamp and blacklist are sound; the default
  haircut is not wired end to end.
- Economic result: an agent cannot lock an impossible payable (floor is
  clamped to the quote band), but the "permanent buyer-default haircut" outcome
  cannot occur because the marker is never created.

## Index

| Document | Covers |
| --- | --- |
| `stage-forward-terms.md` | `FORWARD_TERM_BANDS`, `signForwardContract`, `ignoredArgs`, receivable |
| `stage-default-standing.md` | `BUYER_DEFAULT_HAIRCUT_PCT`, `buyerDefaultKey`, blacklist, `buyerStanding` |
| `findings-and-fixes.md` | ranked findings |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Critical: 0 · High: 0 · Medium: 1 · Low: 2.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified` (file:line) plus the committed design docs.

## Enhancement pass

Verdict unchanged (Partially functional). Re-verified against current source:
F1 confirmed (`marketing-contracts.ts:836-841,894-969`; no production writer of
the `buyer_default:` marker), F2 confirmed (`buyerStanding` lives in
`apiary-quality.ts:497`/`buyer-standing.ts`, not `reputation.ts`), F3 confirmed
(`markets.ts:551-552,586-593`; floor/basis absent from
`REJECTED_PRICE_ARG_KEYS`). F1's fix was improved with an explicit trigger and
invariant; no new findings. Counts: confirmed 3, corrected 0, invalidated 0,
new 0.
