# Verification - diversified/ancillary-income farmer

## Recorded inputs

Seed `18`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `AGRITOURISM_OFFERINGS`, `hostAgritourism`, `convertFieldToEnergy`, `settleEnergyContracts`, `buildDigester`, `settleBiogasRevenue`, `applyDigestate`, `retireDiversifiedEnterprise` | `src/farmbench/engine/diversified-enterprises.ts:32,501,639,852,1066,1202,1494,1350` |
| `diversifiedDecommissionLiabilityCents`, `diversifiedDisposalProceedsCents` | `src/farmbench/engine/diversified-enterprises.ts:401,424` |
| `ancillaryIncomeCents`, `phaseAncillaryCapCents`, `ancillaryDominanceGuard`, `customWorkMarginCents`, `customWorkLateLiabilityCents` | `src/farmbench/engine/ancillary-income.ts:50,41,183,128,148` |
| `powerExportQuoteCents`, `settlePowerExport`, export once key | `src/farmbench/engine/power-system.ts:596,630,623` |
| Diversification tools | `src/farmbench/tools/registry/diversification.ts:152,190,261,301,313,325,350,384,424,644` |

## What the source establishes

- Each diversification enterprise has a registered tool, engine-derived revenue, once-keyed settlement and NAV/liability treatment.
- The power-export alias pair shares one settlement engine.

## What the source cannot establish

- Profitability of a diversified 365-day run (provisional bands, no fixed-seed run).
- Whether an agent will call the manual annual settlements in time in practice.
