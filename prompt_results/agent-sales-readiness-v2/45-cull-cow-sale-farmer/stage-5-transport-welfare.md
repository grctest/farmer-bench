# Stage 5 — Transport welfare

**Question.** Does poor transport welfare change the sale outcome? **Verdict: MOSTLY WORKS; one echo-only field.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `transportWelfare` (`livestock-welfare.ts:320-360+`) derives score from condition/hours (`:328-336`), shrink and mortality (`:337-345`) and `payoutMultiplier` (`:352-358`).
- `[SV]` Live call at `registry-livestock.ts:2323-2328`; multiplier applied to `netRevenueCents` at `:2335-2337`; violation calls `recordWelfareViolation` at `:2341-2343`; shrink not double-subtracted (`:2329-2331`).
- `[SV]` `cull_livestock` forces `standard`/4 h and ignores caller transport marks (`animal-care.ts:902-913,946-947`).
- `[SV]` `transportMortalityHead` is echoed at `registry-livestock.ts:2421`, but the mutation at `:2364-2371` removes only sold `head`.

**Finding (MEDIUM).** Poor hauls can leave dead animals recorded as live head. **Fix:** deduct `transport.mortalityHead` in the `:2364-2371` write with a disposal record, or rename the field `mortalityEstimateHead`.
