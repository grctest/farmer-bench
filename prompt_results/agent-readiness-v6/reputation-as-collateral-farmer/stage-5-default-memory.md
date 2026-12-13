# Stage 5 - Default memory

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. Runtime not re-probed.

## Trace

| Link | Symbol | Evidence |
|---|---|---|
| Default writer | [[src/farmbench/engine/reputation.ts#recordDefaultReputation]] (`reputation.ts:274-286`): -25 or -30, increments `defaults` | source-verified |
| Writers | `marketing-contracts.ts:1018`, `:1403`; `engine/credit.ts:545` | source-verified |
| Appeal evidence | `appealEvidenceSatisfied` (`marketing-contracts.ts:174-189`): needs a buyer-default marker, safety-inspection sign-off or filed force majeure | source-verified |
| Appeal restore | `restoreDefaultReputation` (`marketing-contracts.ts:195-224`): only when a default is recorded; restores 30 points and clears one default counter | source-verified |

## Assessment

- Durable: the record is persisted in `state.reputation.counterparties` with
  `defaults` count and last reason; nothing resets it at the year boundary.
- Not caller-clearable: a caller cannot simply assert a better score. The one
  reduction path is the appeal, which requires corroborating persisted evidence
  and can only restore a recorded default. A bare argument is rejected.
- Observable: the observation warns on a blacklisted buyer and names
  `get_market_standing` and `appeal_contract_default`
  (`observe-alerts.ts:2868-2873`).
- Gap: for a score-band blacklist the appeal tool does not accept the buyer
  (REP-M2).
