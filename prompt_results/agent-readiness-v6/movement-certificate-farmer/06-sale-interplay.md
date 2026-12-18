# Stage 6 — Sale interplay

**Stage verdict: Fully functional.** Every live-animal and livestock-product outlet routes through the authoritative `livestockSaleGate`, forwards its stable code, `daysRemaining`, `withdrawalTicksRemaining`, `blockedIds`, evasion fine and (except cull — MV-F6) `enablingTool`. Certificate, standstill, quarantine, withdrawal, deadstock, control-zone and maturity gates are checked in one order; recovery tools are named by `livestockSaleEnablingTool`.

## Outlets and gate call sites (source-verified)

| Outlet | Public tool / action | Gate call site | Notes |
|---|---|---|---|
| Live sale | `manage_livestock action=sell` | `registry-livestock.ts#liveHeadSaleGateBlock` :2648, called from `sellLivestock` :2833 | `allowImmatureLiveSale:true`; remaps deadstock to `DEADSTOCK_REJECTION_CODE`; adds `withdrawalCauseView` |
| Cull | `cull_livestock` | `registry/animal-care.ts:1283` | Rejection omits `enablingTool` (MV-F6) |
| Auction | `manage_livestock action=auction` / `manageLivestockDepth` | `registry-livestock-depth.ts:285` | `allowImmatureLiveSale:true`; `AUCTION_RESERVE_FRACTION` engine-owned |
| Processor delivery | `manage_livestock action=processor_delivery` | `registry-livestock-depth.ts:528` | adds residue test + welfare floor |
| Carcass delivery | `send_to_processing` | `registry/markets.ts:1418` and depth path; gate via `livestockSaleGate` at markets.ts:1533 | species cull-product matching, `processorSlotLedgerKey` |
| Product sale | `sell_product` | `registry-livestock-sales.ts:419` (per-herd loop) and `:1392` (head-removing scheduled pickup) | `livestockLotWithdrawalBlock` at :783; `lotFoodSafetyBlock` at :619 |
| Market sale | market channel tools | `registry/markets.ts:1533` | — |

## Gate internals

`livestockSaleGate` (`livestock-sale-gate.ts#livestockSaleGate`, :471-755) checks in order:

1. clinical sickness (`isClinicallySick`, persisted flag) → `CLINICAL_SICK`;
2. `arrivalStandstill` → `STANDSTILL_BLOCK` + `daysRemaining` (stage 3);
3. `herdQuarantined` → `QUARANTINE_BLOCK`;
4. `quarantineUntilDay > ordinal` → `QUARANTINE_BLOCK` + days (bought-in);
5. material-vector episode / fresh pending marker → `QUARANTINE_BLOCK`;
6. standstill radius / control zone → `STANDSTILL_BLOCK` / `CONTROL_ZONE_BLOCK`;
7. `saleGateForHerd` withdrawal with optional `animalIds` → `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL`;
8. dead individuals → `DEADSTOCK_NOT_SALEABLE` + `blockedIds`;
9. `certificateForHerd` → `CERTIFICATE_REQUIRED` when null;
10. broiler maturity (unless `allowImmatureLiveSale`) → `IMMATURE_BATCH`;
11. allow → `postEvasionFine(state, input.evasion ?? movementEvasionFromHerd(herd))`, `OK` with `certificateId`.

`livestockSaleEnablingTool` (`livestock-sale-gate.ts:124-137`) maps: clinical sick→treat, standstill/control-zone/quarantine→`standstill_status`, certificate required→`manage_livestock action:movement`, deadstock→depopulate, immature→feed. Every hint resolves to a registered provider-visible name via `enablingToolCoverageReport` (registry.ts:1010-1016; installed at :973-975). Note: the standstill/quarantine hint is a read-only status tool — it discloses state rather than clearing the time-based gate (MV-F4).

## Partial-scope handling and post-rejection state

- `saleGateForHerd` (`livestock-cohorts.ts#saleGateForHerd`, :1730+) validates `animalIds`: rejects empty, duplicate, missing, dead or non-active ids with `ANIMAL_NOT_FOUND`/`DEADSTOCK_NOT_SALEABLE` before any withdrawal math, so a retry cannot resell retired animals or invent ids to bypass withdrawal.
- All rejection branches return `state: gate.state`, which equals the pre-call state because the evasion fine is posted only in the allow branch (`livestock-sale-gate.ts:740-754`). No cash/head/inventory mutation precedes a refusal (source-verified across the call sites listed above).
- Post-allow settlement: `removeHeadAndValue` + `livestockSaleBookValueEntries`/`livestockWriteOffEntries` post book value offset and proceeds once; `appendHerdMovement` stamps a sale/processing row; `lotFoodSafetyBlock`, `liveWeanedHead` and `weanedPremiumCentsFromLot` keep product/lot economics consistent.

## Ledger / NAV

Double-entry via `postLedgerEntry` (`ledger.ts#postLedgerEntry`), balanced postings with monotonic `POST-` ids. Terminal herd value is owned by `zone-observability.ts#livestockNavValueCents` and scored through `scoring.ts#environmentalQualityBreakdown` (single-authority adjustment), so a sale moves NAV once. `terminalSettlementPosting` posts only on the forced-liquidation basis.

## Observation / alerts

`get_herd_status` publishes withdrawal countdown/cause and certifications; `get_livestock_movements` publishes certificates; `get_observation` publishes standstill days and notices; sell readouts publish residue-test rows and lot lineage (`lat.md/livestock.md#Herd detail and withdrawal chain`). Rejections are specific and non-destructive.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Every outlet registered once; correct phase/domain |
| Reachable | Pass | Herd + inventory/cash prerequisites are state-derived |
| Executed | Pass | All seven outlets call the one `livestockSaleGate` |
| Effective | Pass | Certificate/standstill/quarantine/withdrawal/deadstock all change sale outcome |
| Observable & recoverable | Pass except cull hint (MV-F6) | Stable codes + enabling tools; non-destructive |
| Settled & durable | Pass | Once-keyed postings, balanced ledger, bounded movement rows |
| Repeatable & economical | Pass (not re-probed) | Retry after clearing the named gate settles; repeated refusal posts nothing |

## Linked findings

- MV-F6 (Low): cull outlet does not forward `enablingTool`/`blockingTreatmentId` on refusal.
