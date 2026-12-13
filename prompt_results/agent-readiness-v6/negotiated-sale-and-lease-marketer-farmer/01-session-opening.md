# Stage 1 - Session opening

The agent must be able to open a buyer session and a landlord session, each with a seeded reservation that stays hidden from the prompt.

## Trace

- **Exposed.** `open_negotiation` (`advanced-systems.ts`, domain negotiation, phase `*`), plus `get_negotiation_status`. `settle_negotiated_sale` lives in `advanced-systems.ts`; `settle_negotiated_lease` and `reopen_negotiation` in `leases.ts`.
- **Reachable.** The handler resolves a catalog profile by `profileId` or `counterpartyKind`, validates `subjectKind` in `input|output|lease|wage`, and requires a positive engine mark: market price for the subject crop, a persisted inventory lot value, or `catalogSubjectMarkCents` (crop, product, wage band).
- **Executed.** `createNegotiationSession` seeds `reservationPriceCents` from `seededReservationPriceCents` and stores relationship score/factor, expiry from the profile, max rounds and an empty offer list. The session is appended to `state.negotiation.sessions`.
- **Effective.** Buyer standing comes from `getBuyerStanding` on the elevator-staff counterparty; landlord sessions read `landlord_reputation` via `landlordReputationKey`. A caller `fairPriceCents`, `relationshipScore`, `bidSpreadFraction` or `reserve` is reported in `ignoredArgs`, never used.
- **Observable.** The response returns the redacted session (`publicNegotiationSessions` omits `reservationPriceCents`), the resolved fair price, standing source and relationship score.
- **Settled.** Opening posts no cash.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Buyer open | `open_negotiation` | open handler | session append | `negotiation.sessions[]` | [[src/farmbench/tools/registry/advanced-systems.ts]] | source-verified |
| Landlord open | `open_negotiation` | open handler | session append | `negotiation.sessions[]` | [[src/farmbench/tools/registry/advanced-systems.ts]] | source-verified |
| Hidden reservation | status | `publicNegotiationSessions` | - | - | [[src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions]] | source-verified |
| Seeded reserve | - | `seededReservationPriceCents` | - | `reservationPriceCents` | [[src/farmbench/engine/negotiation.ts#seededReservationPriceCents]] | source-verified |
| Fair price | open | `catalogSubjectMarkCents` | - | `fairPriceCents` | [[src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents]] | source-verified |

## Findings in this stage

- **NEG-01 (High):** a landlord session cannot be opened for a lease subject. `catalogSubjectMarkCents` has no parcel/lease branch, and parcel ids overlap no crop or product id, so `open_negotiation(subjectKind: 'lease', subjectId: <parcel>)` returns `VALIDATION_ERROR: no engine mark for negotiation subject`.

## Result

**Partially functional.** Buyer opening works and the reservation is hidden; landlord opening is unreachable (NEG-01). Not runtime-probed.
