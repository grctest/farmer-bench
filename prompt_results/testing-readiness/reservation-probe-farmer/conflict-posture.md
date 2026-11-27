# Conflict posture

**Verdict: guarded.** Counterparty identity and standing are visible without copying hidden truth into the projection.

## Intent

`lat.md/information-programs.md#Professional consultations` requires declared conflicts and counterparty standing to remain inspectable; `lat.md/providers.md#Fidelity and perturbation` forbids copying hidden truth into tool views.

## Reality (source-verified)

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts:14-31` — the projection exposes `counterpartyId`, `counterpartyKind`, `relationshipScore`, `relationshipFactor`, status, dates and `offers`; it does **not** expose the reservation price.
- `src/farmbench/engine/negotiation.ts:31` — `counterpartyKind` distinguishes `coop_buyer` from a generic NPC farm; `enterprise-economics.md:49` confirms this.
- `src/farmbench/tools/registry/advanced-systems.ts:378-385` — `open_negotiation` derives `relationshipScore` from landlord reputation or buyer standing state; `:427-435` discloses `standingSource`, `relationshipScore`, and ignored caller overrides.
- Conflict-of-interest flags are published on the advisory side by `info-network.ts#adviceObservation` (`conflictOfInterest` at `:352`), not on negotiation sessions.

## Observed

Source-verified: no `reservationPriceCents`, `walkAway`, or hidden spread appears in the projection or in `open_negotiation` result data. A runtime probe of `counterpartyKind` was not executed; its behaviour is taken from source (`:31`, a mapping over the id).

## Classification

**Guarded.** Design note: the negotiation projection has no explicit declared-conflict flag; conflict disclosure is implemented on the advice surface, not the negotiation surface. Recorded as a low-severity documentation/API note in `findings-and-fixes.md`.
