# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Reputation keys | `COUNTERPARTY.elevator = 'elevator'` and `elevatorStaff = 'elevator-staff'` (`src/farmbench/engine/reputation.ts:17-25`) | source-verified |
| Channel catalog row | `spot_elevator` 'Local elevator spot', channel elevator, delivery slots morning/afternoon (`src/farmbench/catalog/data/markets/markets.json`) | source-verified |
| Named buyer contact exists | `buyer_contact_id: elevator-staff` on the channel (same file) - the prompt's 'no named buyer person ID' premise is resolved | source-verified |

## Trace

- Tool: market sell tools
- Registry: `marketsToolEntries`
- Persisted: reputation seam
- Symbols: `COUNTERPARTY.elevatorStaff`
- Class: source-verified

## Assessment

Pass: the buyer contact is now a real counterparty key, so the prior premise is a resolved finding.
