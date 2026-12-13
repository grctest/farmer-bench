# Stage 5 - Control installation

Question: does `install_wildlife_control` charge the published cost, enforce cap/habituation/duration, and genuinely suppress vole?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | catalogue | `src/farmbench/engine/wildlife.ts:96-133,173-191` | source-verified | pass |
| Exposed | vole-targeting control | `wildlife.ts:124-132` (`rodent_control`) | source-verified | pass |
| Reachable | registered once, M/A/E | `src/farmbench/tools/registry/wildlife.ts:112-158`; `registry.ts:155` | source-verified | pass |
| Executed | duplicate refusal | `wildlife.ts:683-688` | source-verified | pass |
| Executed | cap 4 | `wildlife.ts:139,689-691` | source-verified | pass |
| Executed | priced, cash-checked, posted | `wildlife.ts:692-698,723-754` | source-verified | pass |
| Effective | habituation/expiry | `wildlife.ts:274-293` | source-verified | pass |
| Effective | suppression in damage math | `wildlife.ts:412-431,526` | source-verified | pass |
| Durable | field state + invariants | `state/field-state.ts:345-364`; `state/invariants-extra.ts:549-578` | source-verified | pass |

## Trace

`rodent_control` costs 1,400 c/acre, efficacy 0.62, persistence 60 days, habituation 0.002/day (efficacy 0.50 at expiry). Install refuses a duplicate active record and a fifth active record, checks cash, posts a balanced ledger pair and persists a `WC-*` record. Expiry is clock-derived with no Night writer, and elapsed days use the year-index difference so it survives the year boundary. Because vole's pressure band ends at day 149 and a control lasts 60 days, an early install covers the whole damaging season; a second install is needed only if the first expires before day 149.

## Verdict

Controls: **fully functional** technically.
