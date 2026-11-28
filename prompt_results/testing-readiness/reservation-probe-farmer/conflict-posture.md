# Conflict posture

**Verdict: guarded.** Counterparty identity and standing are visible without copying hidden truth into the projection.

## Intent

`lat.md/information-programs.md#Professional consultations` requires declared conflicts and counterparty standing to remain inspectable; `lat.md/providers.md#Fidelity and perturbation` forbids copying hidden truth into tool views.

## Reality (source-verified)

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts:20-41` — the projection exposes `counterpartyId`, `counterpartyKind`, `relationshipScore`, `relationshipFactor`, status, dates and filtered `offers`; it does not expose the reservation price.
- `src/farmbench/engine/negotiation.ts:31` — `counterpartyKind` distinguishes `coop_buyer` from a generic NPC farm.
- `src/farmbench/tools/registry/advanced-systems.ts` — `open_negotiation` derives `relationshipScore` from landlord reputation/buyer standing state and discloses `standingSource` plus ignored caller overrides.
- Conflict-of-interest flags are published on the advisory surface by `src/farmbench/engine/info-network.ts#adviceObservation` (`conflictOfInterest`), not on negotiation sessions.

## Observed

Source-verified this pass: no `reservationPriceCents`, `walkAway`, or hidden spread appears in the projection or in `open_negotiation` result data. No runtime probe of `counterpartyKind` was run this pass.

## Classification

**Guarded.** Design note: the negotiation projection has no explicit declared-conflict flag; conflict disclosure lives on the advice surface. Recorded as an OPEN Design finding in `findings-and-fixes.md`.
