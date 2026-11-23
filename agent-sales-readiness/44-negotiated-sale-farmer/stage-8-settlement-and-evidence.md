# Stage 8 — Settlement and evidence

The last question is whether a fixed-seed 365-day year demonstrates the negotiated agreed price actually landing in cash, receivables, NAV or buyer standing. At single-tool level it does: unit regressions prove cash, lot consumption and reputation. At season level it does not: the committed reference year is produced by `scripted_farm_year`, which has no negotiation calls, and the lat.md docs that describe the baseline are stale relative to the committed artifact. There is no negotiated-sale driver, scenario family or NAV counterfactual for this lens.

## What works

- The 4-phase/365-day clock advances exactly 1460 ticks; the single `--seed 1` dispatcher probe invoked `farmbench run` and returned `steps: 1460`, `navCents: 19359296`, `finalHash: 8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2` (real observed output, `noop_loop` driver). [[lat.md/simulation#Phase clock]]
- A committed, reproducible reference artifact exists: `docs/reference/scripted-year-baseline.json` records `driver: 'scripted_farm_year'`, 365 days, seeds 1/2/3 with `profitCents` 240167 / 1400425 / 1761889 and `profitable: true` on all three, plus opening/terminal NAVs and final hashes (`:1-45`). [[lat.md/validity-evidence#Baselines]]
- Scoring is deterministic and computes NAV from the resulting state (`src/farmbench/engine/scoring.ts#scoreFarmRun`), so any cash a negotiated sale posts would be reflected in NAV — the settlement path itself is real (stage 7). [[lat.md/validity#Publication gates]]
- Night expiry keeps old sessions from leaking across the horizon (`src/farmbench/engine/financial-lifecycle.ts:198-209`). [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **No full-year negotiated-sale evidence.** `src/farmbench/runner/scripted.ts` contains no negotiation call; the baseline's cash comes from the scripted spot/elevator sale path. There is no lifecycle driver or scenario that opens a session, submits rounds, accepts and settles a graded lot, so no artifact shows negotiated agreed-price cash in a 365-day NAV or buyer standing trajectory. [[lat.md/agent-readiness]]
- **Docs contradict the committed artifact.** `lat.md/validity-evidence.md:11` says "the shipped script is profitable on one of the three seeds" and "the regenerated reference is therefore unprofitable on all three seeds"; `lat.md/agent-readiness.md:27` repeat "~$50k in the red". The actual committed JSON shows all three seeds profitable. An agent reading the docs would form a false expectation of the season's economics. [[lat.md/validity-evidence#Baselines]]
- **No counterfactual for the lens.** With no negotiation driver, there is no seed-1 comparison showing that negotiated agreed-price cash beats a spot sale, or that a caller-supplied out-of-band price is rejected in a full-season context rather than only in a unit test.
- The single runtime probe was a `noop_loop` run, so it confirms dispatcher/clock plumbing but cannot confirm tool-level reachability of `open_negotiation` → `make_negotiation_offer` → `settle_negotiated_sale`. The brief's EIO intermittency on `src/farmbench/core/rng.ts` did not reproduce on this one attempt, but the mount is described as flaky; runtime negotiation coverage therefore remains unproven rather than disproven.

## How to fix

- Add a `negotiated_sale` lifecycle driver/scenario (or extend `scripted_farm_year`) that plants and harvests a graded lot, opens a buyer negotiation, submits at least two offers, accepts inside the band and calls `settle_negotiated_sale`, publishing its terminal NAV, cash and buyer score band alongside the existing baseline. [[lat.md/agent-readiness]]
- Reconcile `lat.md/validity-evidence.md:11` and `lat.md/agent-readiness.md:27` with the committed `docs/reference/scripted-year-baseline.json` (all three seeds profitable), or regenerate the artifact if the docs describe the intended state.
- Add a seed-1 counterfactual asserting (a) negotiated settlement cash equals `agreedPriceCents × quantity`, (b) an attempted out-of-band caller price produces `VALIDATION_ERROR` with no lot/cash movement, and (c) buyer standing rises only after a successful settle.
- Once a negotiation driver exists, rerun a fixed-seed dispatcher probe through `createRun` → `createSession` → `invokeTool` to close the runtime gap noted above.

## Evidence

Source-verified + committed artifact: `docs/reference/scripted-year-baseline.json:1-45`; `src/farmbench/runner/scripted.ts` (no negotiation call, verified by search); `src/farmbench/engine/scoring.ts#scoreFarmRun`; `financial-lifecycle.ts:198-209`; `lat.md/validity-evidence.md:11`; `lat.md/agent-readiness.md:27`; probe output recorded in folder README. [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness]].
