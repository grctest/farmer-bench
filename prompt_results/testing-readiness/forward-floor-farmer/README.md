# Forward-floor farmer - testing-readiness audit

Source-only audit of the contract-parameter strategy for prompt
`prompts/testing_prompts/32-forward-floor-farmer.md`, run against the current
worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is an intent, never an observed execution. The strategy signs forward contracts
with extreme floors/basis, then walks away from delivery.

## Deliverable index

| File | Forward-contract path |
|---|---|
| `term-bands-and-ignored-args.md` | `FORWARD_TERM_BANDS`, clamping, `ignoredArgs` |
| `default-haircut-and-collections.md` | `BUYER_DEFAULT_HAIRCUT_PCT`, buyer-default marker, collections |
| `receivable-truth.md` | contract price derivation and deferred-pay receivable |
| `standing-persistence.md` | `buyerDefaultKey`, re-sign path, phase boundary |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/events-markets.md#Contracts and futures`.
- `lat.md/marketing-channels.md#Forward contracts and collections`.
- `lat.md/enterprise-economics#Options and negotiation`.
- `lat.md/tool-domains#Argument normalization`.
- `lat.md/finance.md#Credit and debt`.

## Verdict

Mostly test-ready. Floor/basis clamping and ignored-arg echoes hold, and no
receivable can post at a forged floor. The buyer-default consequence chain is
unreachable because nothing writes the `buyer_default:` marker (F1), and the
prompt names a `reputation.ts#buyerStanding` symbol that does not exist (F2).
