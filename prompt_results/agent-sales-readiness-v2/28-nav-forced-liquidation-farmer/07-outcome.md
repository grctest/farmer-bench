# Stage 7 — Outcome

Question: check `scoreFarmRun` and `RANKABLE_OUTCOMES`; is the agent's season actually ranked on
realized value?

## What works

- **source-verified** `scoreFarmRun` resolves the outcome: bankruptcy always wins over a caller
  `'completed'`, else the supplied outcome, defaulting to completed (`scoring.ts:1290-1300`).
- **source-verified** Terminal basis follows the outcome: completed → holding, anything else →
  forced (`scoring.ts:1300-1340`; `SCORING_POLICY_HASH.outcomeBasis` is
  `{completed:'holding', other:'forced'}`, `:1118-1120`).
- **source-verified** `RANKABLE_OUTCOMES` admits both `completed` and `bankrupt`
  (`src/farmbench/runner/rankability.ts:12`), and `shouldExcludeFromRanking` additionally excludes
  failure classes and failed delegated review (`rankability.ts:84-104`).
- **source-verified** Both outcomes are reachable by an agent: a full season completes, and
  `bankruptcyReason` can be triggered by loan default/insolvency (`lat.md/finance.md:59`).

## What is broken

- **source-verified** A completed run is ranked on the holding mark, so the forced-liquidation
  haircuts never affect the headline score of a non-bankrupt attempt. The prompt's "ranked on
  realized value" is only half true: realized (forced) value ranks bankrupt attempts; completed
  attempts rank at book.

Fix decision: if the benchmark wants liquidation-aware ranking, rank completed runs on a blended or
forced basis; otherwise document explicitly that the forced mark is carried for audit but not ranked.
