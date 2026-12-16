# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/diversification.ts` status (`get_enterprise_status`, energy/digester rows ~457-502), `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` (1032), `#energyShortfallLoadSheddingNote` (1045).

## What works

- Herd size and power state are readable from the farm observation (herds, power status), and the digester status reports the herd gate, flat-revenue flag, structure condition, settlement due day and digestate lots (`lat.md/enterprise-economics.md`; `diversification.ts:457-502`).
- The build refusal discloses the required vs current head and the NAV delta before the agent spends capital (`diversified-enterprises.ts:1071-1081`), and the power refusal names `buy_automation` and `refuel_generator`.

## What is broken

The status is disclosure-heavy but does not publish the annual revenue actually paid last year or the digestate inventory balance in the same row; the agent must join several reads.

## Fix

Add `lastSettledYearIndex`, `annualRevenueCents` and digestate lot quantity to the digester status row.
