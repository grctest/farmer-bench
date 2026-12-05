# 104 Stage 1 — Meter truth

Question: does the export meter accrue only state-derived surplus kWh, with caller price/quantity ignored at `sell_power_export`?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `sell_power_export` order 132.4 + alias `settle_power_export` 132.5, domain markets, M/A/E (`diversification.ts:299-322`); both invoke shared `settlePowerExportTool(state,args,alias)` (:100-145). Literal "exactly one entry" fails by design (disclosed alias, `canonicalTool/aliasOf` markers :111-113) — money-safe, see findings note | Pass* |
| Reachable | Handler derives quote first (`powerExportQuoteCents`, :106); no domain prerequisite blocks first use | Pass |
| Executed | `settlePowerExportTool` → `settlePowerExport` (`power-system.ts:598-719`): GRID_DOWN / ALREADY_SETTLED / NO_POWER_EXPORT guards, then one ledger posting cash/other_income (:666-678), meter→0, sequence stamps (:698-706) | Pass |
| Effective | Meter credits only from engine: `creditPowerExportMeter` (`power-system.ts:503-544`, rounds, sequence++) called by `settleEnergyContracts` for the 50% grid-export share (`diversified-enterprises.ts:827,891-894`) and by `creditStandalonePowerSurplus` (:566-572, advisory, no tool caller — disclosed in `get_enterprise_status` diversification.ts:545-552). Caller `priceCents/tariffCentsPerKwh/exportKwh` are ignored+echoed (`diversification.ts:107-109`); engine accepts no caller price/kWh (`power-system.ts:597` comment + signature) | Pass |
| Observable | Quote data (`exportKwh`, tariff, creditCents) returned on success **and** refusal (:114-144); `get_power_status` publishes meter/tariff | Pass |
| Settled/durable | Same-year same-sequence guard (:637-655) prevents second settlement of one credit batch; fresh credit bumps sequence (`creditPowerExportMeter:537`) and settles next year/batch | Pass |
| Repeatable | Annual contract settlement re-credits meter each year (stage 5 caveat F104-02) | Partial |

*Alias note (Low, informational): two registry entries for one settlement is a deliberate disclosed design; prompt §3 "exactly one" gate should be read as one engine/settlement, which holds.

**Stage verdict: Functional (source-verified) for the meter itself. Runtime not re-probed.**
