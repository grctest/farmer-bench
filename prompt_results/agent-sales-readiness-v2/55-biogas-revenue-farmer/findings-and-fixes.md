# Findings and fixes - biogas-revenue farmer (prompt 55)

Severity: high = value flow unreachable/wrong; medium = reachable but misleading or double-counted; low = polish/consistency. Source-only run; runtime not re-probed.

Counts: **0 high, 2 medium, 4 low, 1 informational.**

## Medium

### F1 - Digester does not consume manure; digestate double-counts the nutrient stream

- Evidence: `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (`:1078`) and `#settleBiogasRevenue` (`:1214`) read only `state.livestock` head; no manure-pool call exists in the file (grep for `manure` finds only the comment at `:298`). `src/farmbench/engine/manure-storage.ts#removeManureFromPool`/`#drawManureFromStorage` are the manure authorities and have no digester caller.
- Impact: the same manure can be spread on fields (converted to N/P/K) while the digester mints digestate from head count, so nutrients are counted twice and feedstock is cosmetic.
- Fix: debit the herd manure pool (or stored manure) at settlement and derive `digestateKg` from the withdrawn mass; keep the flat contract cash if intended, but publish `feedstockKg` from state.

### F2 - `settle_biogas_revenue` reports flat cash that the ledger does not support

- Evidence: `src/farmbench/tools/registry/diversification.ts:350-380` overrides `revenueCents` with `DIGESTER_ANNUAL_REVENUE_CENTS` and returns `flatCashCents: DIGESTER_ANNUAL_REVENUE_CENTS`, while `settleBiogasRevenue` posts digestate production (`fertilizer`/`cash`, 2c/kg) and handling (`fertilizer`/`cash`, 1c/kg): net cash is `1,000,000 - 3*digestateKg`.
- Impact: at 100 head the tool overstates cash by 3,000c; at 1,000 head by 30,000c. Herd size silently changes net cash despite the "flat" label.
- Fix: return `contractRevenueCents` and a ledger-derived `netCashCents`, or stop overriding the engine's `revenueCents`.

## Low

### F3 - Herd and power gate only at construction; no ongoing gate

- Evidence: `buildDigester` checks `head >= DIGESTER_MIN_HEAD` and `powerAvailable`; `settleBiogasRevenue` (`:1214`) checks neither, and pays the flat contract with `digestateKg = max(1, head*10)` even at zero head.
- Impact: a herd sold down or an outage does not stop the annual payment; "herd-size-gated" is a build-time property only.
- Fix: re-check the gate at settlement (or document the flat contract as herd-independent and stop deriving digestate from head).

### F4 - Caller price/args silently ignored on digester tools

- Evidence: `build_digester` and `settle_biogas_revenue` ignore `args`; no input schema rejects price keys (`tools/registry/diversification.ts:325-380`); contrast `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:770`).
- Impact: no value leak, but an agent that passes a price gets `OK` with no indication it was ignored.
- Fix: declare closed schemas or return `VALIDATION_ERROR` with `{ rejectedArgs }` for price/kWh keys.

### F5 - Observation exposes only a digester count, not status or terms

- Evidence: `observe.ts:2553` (`digesters: number`) and `:3892`; `observation.sales.energyExport` requires `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:1346`) and `digesterNavDeltaCents()` is 0 (`diversified-enterprises.ts:1035-1042`).
- Impact: the default observation never shows the biogas revenue term; the agent must call `get_enterprise_status`.
- Fix: emit a digester status slice (installed, gateMet, annualRevenue, lastSettledYear, digestate kg) whenever a digester exists.

### F6 - `sell_power_export` opportunity is offered for a digester-only farm

- Evidence: `profit-opportunities.ts:640-645` shows `sell_power_export` when `power.exportMeterKwh > 0 || energySites.length > 0 || digesters.length > 0`; a digester never credits the export meter (`settleBiogasRevenue` has no `creditPowerExportMeter` call).
- Impact: the hint leads to `NO_POWER_EXPORT` (`power-system.ts:695`).
- Fix: drop `digesters.length` from that visibility condition (or add a separate biogas settlement hint).

## Informational

- **F7 - No day gate on annual settlement.** `settleBiogasRevenue` gates only on the year once key, so the flat annual payment and digestate can be collected on day 1 of each year. Add a `clock.day >= 365` check or sum elapsed days.
