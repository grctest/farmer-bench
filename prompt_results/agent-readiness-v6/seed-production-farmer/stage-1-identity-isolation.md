# 99 Stage 1 — Identity and isolation

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `sign_specialty_contract`, `record_isolation`, `get_specialty_terms` (`markets-specialty.ts`); planting/activation SKU gates in work-order handlers |
| Reachable | Partial | SKU gate fires only when a signed programme exists: planting checks `programmeId !== undefined` (`registry-work-order-planting.ts:1089-1110`); activation derives programme from the plant effect's contract (`registry-work-order-activation.ts:691-708`) |
| Executed | Partial | `isApprovedSeedSku` fails closed (unknown programme/SKU → false, `specialty-contracts.ts:559-575`); `seedSkuGateMet` **fails open** when programme is undefined, terms missing, or the approved list is empty (:600-610) — SP-03. Settlement-side `specialtyIdentityGates` requires a recorded `approvedSkuId` and `stewardshipAuditPassed` (:1184-1189,1217-1218), so the fail-open planting gate is backstopped at settle time, not closed |
| Effective | Partial | `record_isolation` persists the **caller-supplied** `distanceM` with no spatial neighbour check (`markets-specialty.ts:740-787`) — isolation is an attestation, not a measurement (SP-07) |
| Observable | Pass | `get_specialty_terms` publishes documents/obligations/traps; settlement refusal names the failing gate via `specialtyIdentityFailures` (:1231-1237) |
| Settled/durable | Pass | Identity record stamps ride field/lot `specialtyIdentity` and survive to settlement |
| Repeatable | Pass | Re-signing/re-recording replaces the record deterministically |

Alias note: `seed-corn_early` normalizes to `seed-corn` for the approved list (:568-574); the hybrid-alone bypass is mitigated at settlement by `cornEarlyBlocked` requiring an in-tolerance off-type sample (:1178-1183) — see SP-08.
