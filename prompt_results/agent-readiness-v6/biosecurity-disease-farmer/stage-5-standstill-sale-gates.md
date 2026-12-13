# Stage 5 - Standstill and sale gates

Goal: every livestock outlet rejects before inventory/head/cash mutation on arrival standstill, quarantine, withdrawal, clinical sickness, deadstock, certificate, control zone and immature batch, and all outlets enforce the same gates.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Outlet matrix

| Outlet | Tool entry | Gate call site | Blocks before mutation |
|---|---|---|---|
| Live head sale | `manage_livestock action=sell` (`src/farmbench/tools/livestock/registry-livestock.ts#livestockToolEntries`, order 81) | `liveHeadSaleGateBlock` (`registry-livestock.ts:2640-2700`) called at `:2833` | yes - gate runs before `removeHeadAndValue` |
| Live auction | `manage_livestock action=auction` via `manageLivestockDepth` | `registry-livestock-depth.ts:284-320` | yes |
| Processor queue delivery | `manage_livestock action=processor_delivery` via `manageLivestockDepth` | `registry-livestock-depth.ts:528-560` | yes |
| Economic cull | `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts#animalCareEntries`) | `liveHeadSaleGateBlock` at `animal-care.ts:1018` | yes |
| Product sale / milk | `sell_product` (`registry-livestock-sales.ts`) | `livestockProductGateBlock` (`registry-livestock-sales.ts:421-470`) plus milk hold at `:400-419` | yes |
| Scheduled pickup | `sell_product` with pickup (`registry-livestock-sales.ts:1404-1445`) | `livestockSaleGate` | yes |
| Process livestock | `process_livestock` (`animal-care.ts:1136`) | `animal-care.ts:1263-1295` | yes |
| Send to processing | `send_to_processing` (`src/farmbench/tools/registry/markets.ts`, entry at `:1390`) | `markets.ts:1505-1540` and `:1983` | yes |

All eight call the single authority `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, so outlet parity is structural rather than copied.

## Gate order (source-verified)

`livestockSaleGate` (`livestock-sale-gate.ts:476-760`) checks, in order:

1. `CLINICAL_SICK` from the persisted flag only (`:510-519`; `#isClinicallySick` reads `herd.clinicalSick === true`, `src/farmbench/engine/livestock-health.ts:47-49`).
2. Arrival standstill `STANDSTILL_BLOCK` (`:521-535`).
3. Disease quarantine `QUARANTINE_BLOCK` (`:536-545`).
4. Bought-in quarantine `QUARANTINE_BLOCK` (`:546-558`).
5. Active material-vector episode and fresh pending marker `QUARANTINE_BLOCK` (`:562-597`).
6. Standstill radius and HPAI control zone `STANDSTILL_BLOCK`/`CONTROL_ZONE_BLOCK` (`:598-651`).
7. Treatment withdrawal `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1708`) (`:653-671`).
8. Deadstock `DEADSTOCK_NOT_SALEABLE` (`:673-690`).
9. Certificate `CERTIFICATE_REQUIRED` (`:692-702`).
10. Broiler maturity `IMMATURE_BATCH` (`:704-743`).
11. Only then the bounded evasion fine `postEvasionFine` (`:745-751`).

## Evidence matrix

| Gate | Persisted truth | Caller value handling | Class |
|---|---|---|---|
| Withdrawal | `HerdState.treatments`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` (`:175-183`), max outstanding course (`#checkLivestockSaleAllowed`, `:201-245`) | `animalIds` can narrow, never widen; mixed scopes report `WITHDRAWAL_ACTIVE` / `COHORT_MIXED_WITHDRAWAL` | source-verified |
| Clinical hold | `HerdState.clinicalSick` | no caller health/grade label is read (`livestock-health.ts:47-49`) | source-verified |
| Deadstock | `HerdState.individuals` status/health | scoped by animal ids | source-verified |
| Certificate | `HerdState.movements` / `purchaseOnFile` | caller certificate ignored and echoed | source-verified |
| Evasion fine | `evasionMarker` / ledger once key `settlement:livestock-evasion-fine:<movementId>` (`livestock-sale-gate.ts:333-338`) | once-only; cash first, remainder to `accounts_payable` (`:391-412`) | source-verified |
| Rollback | handler returns the unmutated state on refusal | outlets return `gate.state` (the fine-only change) and no head/inventory/cash sale movement | source-verified |
| Recovery | quarantine/standstill age out on the Night tick (`livestock-disease.ts:211-272`); withdrawal clock is tick-based | `standstill_status` and `inspect` name the block | source-verified |

## Trace

Outlet -> `livestockSaleGate(state,{herd,ordinal,currentTick,animalIds?})` -> ordered gates -> `saleGateForHerd` / `certificateForHerd` / `arrivalStandstill` / `standstillStatus` / `postEvasionFine` -> refusal returns before the outlet's `removeHeadAndValue`, inventory draw or ledger sale posting. The evasion fine may be the only state change on a refusal; it is a fine, not a sale.

## Notes

- The fine now settles at evasion time in `registry-livestock-followups.ts:282`, so the earlier "no fine until a later sale" gap is closed in current source; the sale-gate call remains as a once-keyed backstop for migrated markers.
- `manageLivestockDepth` refusals do not echo `evasionFinePosted`/`evasionFineCents`, unlike the other outlets (Low parity drift; the fine has already settled).
- No outlet accepts a caller standstill/quarantine/withdrawal clear flag; those are echoed as `ignoredArgs`.

## Verdict

Functional (source-verified). One shared gate, ordered, state-derived, and called before mutation at every livestock outlet.
