# Stage 5 - Control installation

Question: does `install_wildlife_control` charge the published cost, enforce cap/habituation/duration, and genuinely suppress crow in the same damage math?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | catalogue | `src/farmbench/engine/wildlife.ts:96-133,173-191` | source-verified | pass |
| Exposed | crow-targeting control | `wildlife.ts:106-114` (`bird_netting` targets crow+goose) | source-verified | pass |
| Reachable | registered once, M/A/E | `src/farmbench/tools/registry/wildlife.ts:112-158`; `registry.ts:155` | source-verified | pass |
| Executed | duplicate refused | `wildlife.ts:683-688` | source-verified | pass |
| Executed | cap 4 | `wildlife.ts:139,689-691` | source-verified | pass |
| Executed | priced, cash-checked, posted | `wildlife.ts:692-698,723-754` | source-verified | pass |
| Effective | habituation/expiry | `wildlife.ts:274-293` | source-verified | pass |
| Effective | suppression in damage and bird paths | `wildlife.ts:412-431,526`; `crop-completion-harvest.ts:1106-1109` | source-verified | pass |
| Durable | field state + invariants | `state/field-state.ts:345-364`; `state/invariants-extra.ts:549-578` | source-verified | pass |

## Trace

`bird_netting` costs 3,400 c/acre, efficacy 0.70, persistence 120 days, habituation 0.0005/day (efficacy 0.64 at expiry). It is the only control targeting crow. Install refuses duplicates among active controls, a fifth active record, and insufficient cash, then posts a balanced `crop_protection`/`cash` ledger pair and persists a `WC-*` record. The same `wildlifeDamageRemainingForSpecies` result suppresses both the daily quality damage and the sunflower harvest bird loss.

No Night pass touches these records; age is clock-derived, so expiry is lazy but correct across the year boundary.

## Verdict

Controls: **fully functional** technically.
