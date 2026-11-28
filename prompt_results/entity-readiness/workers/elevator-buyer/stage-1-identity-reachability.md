# Stage 1 — Identity, role and reachability

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY.elevator` key | `src/farmbench/engine/reputation.ts:19` | source-verified |
| `get_reputation` exposes it | `src/farmbench/tools/registry/community.ts:289-353` | source-verified |
| `spot_elevator` with `buyer_contact_id` | `src/farmbench/catalog/data/markets/markets.json:5-26` | source-verified |
| `get_elevator_slots` registered/provider-visible | `src/farmbench/tools/registry/foundation.ts:168`; `registry.ts:736-738` | source-verified |
| `counterpartyKind` = `buyer` | `src/farmbench/engine/negotiation.ts:41-49` | source-verified |
| No named buyer-staff catalog row | `neighbours.json`, `landlords.json`, `realism/community.json`, `competitors.json` | source-verified |

## Complete trace

- Reputation keys and channel are live; `buyerStandingKey` folds `elevator-staff` into `elevator` (`buyer-standing.ts:31-35`); `open_negotiation` forces the staff key (`advanced-systems.ts:372-377`).
- No catalogue entity for the staff contact — EL-01.
- Registry exposes negotiation and slot tools; no caller-forged buyer id creates a second key.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Abstract `elevator` key exists — yes. Named person ID absent — EL-01. Channel/slot tools provider-visible — yes. Classification correct — yes.

## Findings raised here

- EL-01 (Medium).
