# Stage 3 - Arrival control

Goal: purchase -> arrival standstill -> certificate -> quick-resale blocking -> unreported-movement exposure.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler / engine | Persisted truth | Class |
|---|---|---|---|---|
| Purchase is recorded | `buy_livestock` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; purchase movement appended at `:2223` (existing herd) and `:2292` (new herd) | `HerdMovementRecordState kind:'purchase'` in `HerdState.movements`, `HerdState.purchaseOnFile` via `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (`:124-193`) | source-verified |
| Arrival standstill | implicit | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (`:1392-1441`), `ARRIVAL_STANDSTILL_DAYS` = 6 | latest purchase ordinal from movements or `purchaseOnFile` | source-verified |
| Standstill blocks sale | every sale outlet | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:521-535`) returns `STANDSTILL_BLOCK` with days remaining | reads `purchaseOnFile` | source-verified |
| Standstill blocks movement | `manage_livestock action=movement` | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`:259-272`, `:298-368`) | `standstill = disease.quarantined || arrival.blocked` | source-verified |
| Certificate required for sale | sale gate | `livestockSaleGate` -> `certificateForHerd` (`livestock-movements.ts:439-478`) -> `CERTIFICATE_REQUIRED` (`livestock-sale-gate.ts:692-702`) | newest certificate on/before the ordinal; native herds self-certify `CERT-NATIVE-<id>` | source-verified |
| Certificate identity is state-derived | movement | `movementCertificateId` (`livestock-movements.ts:106-121`) mints `MOV-<year>-<day>-<herd>-<n>` from a high-water mark | caller `certificateId` is in `IGNORED_MOVEMENT_CLEAR_FLAGS` (`:83-91`) and echoed in `ignoredArgs` (`:93-103`) | source-verified |
| Quick resale blocked | sale | arrival check precedes quarantine/withdrawal in the gate (`livestock-sale-gate.ts:521`) | no caller flag clears it | source-verified |
| Unreported movement | `manage_livestock action=movement unreported=true` | `issueMovementCertificate` (`:298-358`) allows evasion only for `high_path_ai` on a layer/broiler flock, refuses during active withdrawal, writes `evasionMarker` (`:325-331`) | marker `{pathogen, movementId, day, yearIndex}` persists on the herd, independent of the movement ring (`livestock-movements.ts:29-35`, `:484-511`) | source-verified |
| Evasion is priced | movement handler | `registry-livestock-followups.ts:281-352` calls `postEvasionFine` (`livestock-sale-gate.ts:345-454`, 25,000 cents, once-keyed by movement id), records a violation and an `AVIAN_EVASION` notice | fine settles cash/payable in the same call; `evasionFinePosted` echoed | source-verified |
| Contact exposure | movement handler | `registry-livestock-followups.ts:286-331` finds the destination-premises flock, stamps severity 0.6 / 30-day quarantined disease and an `EVASION_SPREAD` notice | no caller-supplied verdict | source-verified |
| Destination contact truth | same | destination is resolved by `defaultPremisesId(candidate) === toPremisesId` | a caller can name any premises string; only a herd actually at that premises is exposed | source-verified |

## Trace

`buy_livestock` -> cash/livestock ledger + purchase movement -> `arrivalStandstill` blocks all outlets and movement for 6 days -> agent issues `movement` certificate (state-derived id) -> `certificateForHerd` releases `CERTIFICATE_REQUIRED` -> sale gate. Evasion path: `movement unreported` -> marker + immediate 25,000-cent fine (cash first, remainder to `accounts_payable`) -> violation/notice -> destination flock exposure. No caller-supplied certificate or clear flag is honoured; `certificateOnFile`, `clearStandstill`, `quarantineCleared`, `withdrawalCleared` are echoed as ignored.

## Verdict

Functional with a paperwork edge (source-verified). The certificate chain and arrival standstill are state-derived and enforced. The edge is that a *transfer* certificate (not a purchase certificate) also satisfies `certificateForHerd`, so a herd can paper a sale with a certificate it issued for itself; the purchase proof for the six-day standstill remains separate and cannot be papered over.
