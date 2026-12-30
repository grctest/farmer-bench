# Probe evidence

## How to reproduce

```sh
bun prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer/probes/probe-biogas-revenue.seed1.ts
```

Script: [probes/probe-biogas-revenue.seed1.ts](probes/probe-biogas-revenue.seed1.ts)
Captured output: [probes/probe-biogas-revenue.seed1.out](probes/probe-biogas-revenue.seed1.out)

- Fixed seed `1`, public dispatcher (`createSession` / `invokeTool`) plus
  `runTick` with `createStandardSystems` for the short persistence check.
- No live model provider was invoked.

## Captured results (highlights)

| Section | Result |
|---|---|
| `orientation` | `herdHead: 60`, `obsHerds` present, `obsPower: null`, `obsEnergyExport: null`, `sales` keys 4 slices |
| `enterpriseStatusBefore` | `gateMet: false`, `headShortfall: 40`, `flatRevenue: true`, `annualRevenueCents: 1000000` |
| `herdGate` | `SCALE_NOT_MET` (`requiredHead: 100`, `currentHead: 60`, `enablingTool: buy_livestock`) |
| `powerGate` | outage → `PRECONDITION_FAILED` `reason: power_unavailable`; `get_power_status.available: false` |
| `build` | `OK`, `cashDelta: -2000000`, `structureResaleValueCents: 1200000`, `navDeltaCents` advertised `0` vs measured `-1000000` |
| `rebuild` | `ALREADY_BUILT` |
| `settle110Head` | `OK`, `annualRevenueCents: 1000000`, `digestateKg: 1100`, `cashDelta: 996700`, `otherIncomeDelta: 1002200`, inventory lot 1,100 kg / 2,200c |
| `settleReplay` | `ALREADY_SETTLED` |
| `settle150Head` | `OK`, `annualRevenueCents: 1000000` (flat), `digestateKg: 1500` |
| `resaleShare` | resale 1,200,000; `sell_structure` refused (`structure backs a digester`); `retire_enterprise` pays 1,200,000 and 200,000 decommission; `retireCashDelta: 1000000` |
| `digestate` | 40 kg applied → `nitrogenKgHa` 95→98, residue +10; same-day replay `ALREADY_APPLIED`; next day `OK` |
| `callerPrice` | `VALIDATION_ERROR` (`must NOT have additional properties`, `ignoredArgs: ["priceCents"]`), `cashDelta: 0` |
| `validSettleAfterRejectedPrice` | `OK`, `cashDelta: 996700` |
| `callerDigestateAmount` | `OK`, caller `kg/nitrogenKgHa` ignored, 40 kg applied |
| `buildCallerPrice` | `SCALE_NOT_MET` — extra key accepted and ignored |
| `yearEndSettlement` | day 365, `OK`, `cashDelta: 996700` |
| `tickProbe` | 8 ticks, 21,558 ms, digester installed, `lastSettledYearIndex: 0`, digestate 1,100 kg, no auto-settlement |

## Gap

A full 1,460-tick 365-day loop was not run: ~2.5 s/tick puts it at ~1 hour.
The probe caps at 8 ticks and positions the clock to day 365 for the year-end
settlement read. No herd-mortality sequence that could drop the herd below 100
head before settlement was exercised.
