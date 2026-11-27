# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports the loop; no fixed-seed 365-day run was executed and the asset's effect is stamp-only.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick`/`buildObservation`/`postLedgerEntry`/`assertStateInvariants` | `engine/tick.ts:80`, `engine/observe.ts`, `engine/ledger.ts`, `state/invariants.ts:104`, `invariants-extra.ts:322` | source-verified |
| Capital 18,000,000¢ + 900,000¢ service + labour posted once | `automation-profiles.ts:81-82`; `automation.ts:388-389`, `:149-192` | source-verified |
| Stamp persistence across year boundary | `herd.missedMilkings/lastMilkDay/lastMilkYear` | source-verified |

## Full trace

- **Public tool / exact schema.** Buy→set→Night→service chain registered.
- **Handler / engine mutation.** Real handlers mutate state; no runtime probe.
- **Night caller.** `runTick`.
- **State + invariants.** Assets/rules bounded.
- **Observation / alert.** Status and notices published.
- **Ledger / NAV.** Capital/service/labour once; milk cash only via gated collect.
- **Exact source symbols.** `runNightAutomations` `automation.ts:374`; `applyAutomationEffect` `automation-effects.ts:507`.
- **Evidence class.** source-verified; **no runtime probe**.

## §3 specific checks

- A standing rule with no executed effect is not profitability: the milker does execute at Night, but its effect is a clock stamp, not milk — RM-02.
- **Economic viability: not verifiable.** Technical support: partially supported.
