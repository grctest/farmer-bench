# Stage 5 - Control installation

Question: does `install_wildlife_control` charge the published cost, enforce cap/habituation/duration, and genuinely suppress rabbit?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | catalogue | `src/farmbench/engine/wildlife.ts:96-133,173-191` | source-verified | pass |
| Exposed | rabbit-targeting control | `wildlife.ts:115-123` (`repellent` targets deer+rabbit+goose) | source-verified | pass |
| Reachable | registered once, M/A/E | `src/farmbench/tools/registry/wildlife.ts:112-158`; `registry.ts:155` | source-verified | pass |
| Executed | duplicate refusal | `wildlife.ts:683-688` | source-verified | pass |
| Executed | cap 4 | `wildlife.ts:139,689-691` | source-verified | pass |
| Executed | priced, cash-checked, posted | `wildlife.ts:692-698,723-754` | source-verified | pass |
| Effective | habituation/expiry | `wildlife.ts:274-293` | source-verified | pass |
| Effective | suppression in damage math | `wildlife.ts:412-431,526` | source-verified | pass |
| Durable | field state + invariants | `state/field-state.ts:345-364`; `state/invariants-extra.ts:549-578` | source-verified | pass |

## Trace

`repellent` costs 900 c/acre, efficacy 0.38, persistence 30 days, habituation 0.009/day - efficacy falls to `0.38 - 30 x 0.009 = 0.11` at expiry. It is the only rabbit control and it also targets deer and goose. Because rabbit damage runs 90 days, full cover needs three sequential purchases (a duplicate active install is refused until the prior one expires), 2,700 c/acre total. Install mechanics - duplicate, cap, cash, balanced ledger, `WC-*` id, clock-derived expiry across the year boundary - are otherwise sound. Recorded as WLD-rabbit-M3.

## Verdict

Controls: **partially functional** for the entity (the control exists and works, but coverage is short-lived and multi-target).
