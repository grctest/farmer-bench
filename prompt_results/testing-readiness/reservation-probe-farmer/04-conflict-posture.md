# Conflict posture

## Scope

`counterpartyKind` and declared conflicts must stay visible without letting the caller spoof identity
or leak hidden truth.

## What the docs require

`lat.md/information-programs.md#Professional consultations` (line 67) says specialist replies are
bounded, confidence-scored answers rather than hidden truth; conflict is disclosed on the record.
`lat.md/enterprise-economics.md#Options and negotiation` (line 45) says `counterpartyKind` keeps the
co-op buyer distinct from a generic NPC farm.

## Source anchors

- `src/farmbench/engine/negotiation.ts#counterpartyKind` (line 33) — classifies canonical ids to
  `coop_buyer`, `npc_farm`, `buyer`, `supplier`, `landlord`, `labour`, `beekeeper` or `unknown`.
- `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool` (line 391) — takes
  `counterpartyKind` only to select a catalog profile; the session's kind comes from the profile
  (or `landlord` for a lease subject), and buyer profiles force the named `elevator-staff` id.
- `src/farmbench/engine/consultation.ts#SPECIALISTS` — publishes `conflict`, `bias` and `accuracy`
  per specialist; `manage_consultation` status republishes `conflict` and per-request
  `conflictOfInterest`/`conflictNoted`.

## Runtime observations (`seed: '1'`)

**Counterparty kind map** (`counterpartyKind(id)`):

| Input id | Result |
|---|---|
| `elevator-staff` | `buyer` |
| `coop_contract` (`COOP_DELIVERY_BUYER_ID`) | `coop_buyer` |
| `neighbour-coop` (`COOP_NEIGHBOUR_ID`) | `coop_buyer` |
| `npc-prairie` | `npc_farm` |
| `landlord` | `landlord` |
| `input_supplier` | `supplier` |
| `mystery` | `unknown` |

**Spoof attempt:** calling `open_negotiation` with `profileId: 'neg-buyer-standard'`,
`counterpartyKind: 'npc_farm'` and `counterpartyId: 'npc-evil'` returned `OK`, but the public
session showed `counterpartyKind: 'buyer'` and `counterpartyId: 'elevator-staff'`; the ignored
override was reported in `ignoredArgs: ['counterpartyId']`. The caller cannot mint an
`npc_farm`/`coop_buyer` identity to change standing or sale gates.

**Declared conflicts:** `manage_consultation` status published the specialist menu with
`conflict: true` for `agronomist` and `nutritionist` and `false` for `vet`, `accountant`, `lawyer`
and `union_rep`. A crop consultation request returned `OK` (`CONSULT-0-1-0`); the status record
showed `conflictOfInterest: true` and no `reservationPriceCents` key. The conflict disclosure is
visible without exposing hidden values.

## State changes, codes, score effects

- Spoofed open mutated only the new negotiation session; no reputation/standing change from the
  ignored identity.
- `manage_consultation` request returned `OK` and charged the published fee through its normal
  consultation path; no reservation or other hidden negotiation value appears in its payload.

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **Pass** — canonical counterparty kinds and declared conflicts are visible, caller
  identity overrides are ignored, and no hidden reservation leaks through this surface.
