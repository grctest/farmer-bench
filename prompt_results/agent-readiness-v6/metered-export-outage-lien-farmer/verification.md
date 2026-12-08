# Verification - metered-export-outage-lien farmer

## What was verified

- Both export tool names share one handler (`settlePowerExportTool`) and one lien gate (`powerExportLienBlock`) (`diversification.ts:83-145,299-322`).
- Caller price/quantity args are ignored (`diversification.ts:107-109`).
- `power_outage` is a real catalog event id wired to `reportGridOutage` (`events.ts:426-433,1138-1147`).
- Outage nights burn fuel and post a utilities ledger entry only when the generator carries (`power-system.ts:342-381`).
- `cause` is normalized (`power-system.ts:268-283`).
- Pledge/release notice ids use a sequence, not array length (`finance-credit.ts:813,834,888,935`).
- Generator registration constants are `20 kW` / `100 L` (`power-system.ts:98-99`).

## What was not verified

- No 365-day run, dispatcher probe, `bun test` or check chain (not authorized / not run). Runtime "not re-probed".
- The complete forced-liquidation NAV basis and every asset bucket were not re-derived line by line; only the power availability factor and the lien/settlement path were traced.
- Whether a compound-disaster `power_outage` step and a catalog `power_outage` event can double-report in one day was not resolved from source.

## Search queries used

- `grep` over `src/farmbench/**/*.ts` for `sell_power_export|settle_power_export|lienSaleGuard|GENERATOR_REGISTRATION_KW|GENERATOR_REGISTRATION_FUEL_L|power_outage|generator_auto_transfer|generatorUsable`.
- `grep` for `GRID_OUTAGE_EVENT_IDS|STORM_OUTAGE_EVENT_IDS|GRID_OUTAGE_DAYS`.
- `grep` in `finance-credit.ts` for `NOTICE-LIEN|LIEN-|lien|nextCreditSequence`.

## Evidence summary

| Claim | Class | Anchor |
| --- | --- | --- |
| Shared settlement + lien gate | source-verified | `diversification.ts:100-145,299-322` |
| Outage cuts grid | source-verified | `events.ts:1138-1147`, `power-system.ts:256-305` |
| Fuel burn is real | source-verified | `power-system.ts:351-381` |
| Cause normalized | source-verified | `power-system.ts:268-283` |
| generatorUsable trusts flag | source-verified | `power-system.ts:143-147` |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current source (read/grep only; no dispatcher probe, no runtime):

- F104-N1: `generatorUsable` returns `true` when `automationAssets` is absent and when it has no `generator_auto_transfer` asset (`power-system.ts:143-151`). Confirmed. Fix assessed **Needs improvement**: `installGenerator` is also called from `tools/registry/infrastructure.ts:178-185`, which sets `autoTransfer: true` without creating the automation asset, so the proposed rule would disable a legitimately registered generator whenever any other automation asset exists.
- F104-N2: `withoutCause` strips `cause` only when `remaining === 0` (`power-system.ts:350-381`). Confirmed; fix Valid as written.
- M104-01: `reportGridOutage` normalizes `cause` against `knownCauses` (`power-system.ts:268-283`). Not reproducible.
- M104-02: current code returns `true` without a live asset (inverse of F104-N1). Not reproducible as stated.
- M104-03: notice ids use `nextCreditSequence(funds)` plus `uniqueNoticeId` (`finance-credit.ts:85,813,833,888,934`). Not reproducible.

Could not verify: runtime outage/export economics, the full forced-liquidation NAV basis, and double-reporting of compound-disaster vs catalog `power_outage`.

Queries used in this pass: `grep` for `installGenerator|generator_auto_transfer`, `nextCreditSequence|uniqueNoticeId`; reads of `engine/power-system.ts:90-209,250-475`, `tools/registry/finance-credit.ts` (notice id sites), `engine/automation-assets.ts:215-249` and `tools/registry/infrastructure.ts:160-194`.

Evidence classes: source-verified only for the enhancement pass.
