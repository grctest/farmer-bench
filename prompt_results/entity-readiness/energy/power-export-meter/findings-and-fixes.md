# Findings and fixes — power export meter (`power_export_meter`)

Ranked Critical / High / Medium / Low. Each finding names the exact file/symbol to change and a paired positive and negative regression scenario. All classifications below are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| PE-NAV-RECEIVABLE | Medium | Open (source-verified) | The unsettled export receivable is not priced into NAV |
| PE-NO-SETTLEMENT-DEADLINE | Medium | Open (source-verified) | No proactive settlement deadline/alert for a credited export meter |

Counts: Critical 0, High 0, Medium 2, Low 0.

---

## PE-NAV-RECEIVABLE — The unsettled export receivable is not priced into NAV

**Severity:** Medium
**Status:** Open (source-verified). Historic ID retained from the prior audit lead; re-derived from current source.

**Claim.** A positive `extendedSystems.power.exportMeterKwh` is an earned, determinable claim (`powerExportQuoteCents(state).creditCents` cents) but scoring ignores it until `sell_power_export` posts cash. NAV therefore understates the farm between metering and settlement, and the agent's wealth read disagrees with the status quote. This is the "standing claim" risk in economic form.

**Evidence.**
- `src/farmbench/engine/scoring.ts#computeNav` builds `receivables = pricers.accountBalance(state, 'receivables')` (L811) and sums it into NAV (L901, L960). It never reads `extendedSystems.power.exportMeterKwh`.
- `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (L524–565) and `#powerExportQuoteCents` (L598–618) are the only meter/quote authorities; neither posts to the `receivables` ledger account.
- `src/farmbench/engine/power-system.ts#settlePowerExport` (L703–716) posts directly `cash`/`other_income` at settlement and clears `exportMeterKwh` (L736) — so once settled, the claim correctly vanishes from any new receivable bucket; there is no double-count risk.
- `lat.md/scoring.md` currently lists power continuity as the only export-adjacent NAV bucket (opt-in haircut), confirming no receivable producer exists.

**Exact fix.** `src/farmbench/engine/scoring.ts#computeNav` (and, if the detailed breakdown is kept in sync, `computeDetailedNav` / `navAssetTotalCents`): add a signed `powerExportReceivableCents` bucket equal to `powerExportQuoteCents(state).creditCents` when `state.extendedSystems?.power?.exportMeterKwh > 0`, otherwise 0; include it once in the receivables/other-income side of the holding (and forced-liquidation, at par per `NAV_BUCKET_BASES`) total. Import `powerExportQuoteCents` from `src/farmbench/engine/power-system.ts` so the valuation uses the single authority; do not recompute `kwh × 8` in scoring. Because `settlePowerExport` clears the meter, the bucket is self-clearing at settlement — add a `NAV_BUCKET_PRODUCERS` row documenting the producer seam.

**Regression scenarios.**
- **Positive:** credit 1,333 kWh to a live meter (quote 10,664¢) and compute NAV: `powerExportReceivableCents` = 10,664, NAV rises by 10,664 versus a zero-meter control; then `sell_power_export`, verify the bucket is 0 and cash rose by 10,664 with no NAV double count.
- **Negative:** zero/absent meter and grid-down-with-meter states produce exactly 0 receivable delta; a duplicate settlement does not create a second receivable; forced-liquidation reconciliation still sums parts to the whole.

---

## PE-NO-SETTLEMENT-DEADLINE — No proactive settlement deadline/alert for a credited export meter

**Severity:** Medium
**Status:** Open (source-verified). Historic ID retained from the prior audit lead; re-derived from current source.

**Claim.** Once kWh are metered, nothing tells the agent *when* to settle. Status and observation expose `lastExportDay` and `settlementDueDay` (for the upstream energy contract) and a static `enablingTool: 'settle_power_export'`, and `get_profit_levers` lists a `sell_power_export` opportunity — but there is no deadline or alert keyed to the positive meter. A credited balance can therefore sit unpaid across phases and into the next year, which is precisely the standing-claim failure this prompt exists to surface.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#get_power_status` L1006–1031 publishes `exportQuote`, `settlementDueDay` (energy-contract day 365), `lastExportDay`, `enablingTool:'settle_power_export'` — no export-settlement deadline.
- `src/farmbench/engine/observe-views.ts` L1790–1801 publishes `slices.energyExport` with `enablingTool` but no `dueDay`/deadline.
- `src/farmbench/engine/observe.ts` `publishedDeadlines` (L4304–4307) has no export-meter entry; the `energyExport` slice type (`observe.ts` L2395–2401) has no due date.
- `src/farmbench/engine/power-system.ts` alerts are generator-only (`lowGeneratorReserveAlert` L805–828; `OUTAGE_FUEL_EXHAUSTED` notice L406–422). `settlePowerExport`'s `NO_POWER_EXPORT`/`GRID_DOWN` paths reactive, not proactive.
- The state-aware next tool does exist (`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` L1050–1057), so discovery is possible; only time pressure is missing.

**Exact fix.** Add a published, deduped export-settlement deadline/alert: in `src/farmbench/engine/power-system.ts`, introduce e.g. `powerExportSettlementDeadline(state, yearIndex = state.clock.yearIndex)` returning `{ id: 'power-export-settlement:<year>:<exportCreditSequence>', dueDay: ENERGY_SETTLEMENT_DAYS, enablingTool: 'sell_power_export', exportMeterKwh, creditCents }` only when `exportMeterKwh > 0` and the last settled sequence is behind the current credit sequence; wire it into `src/farmbench/engine/observe.ts` `publishedDeadlines` (or `buildObservation` deadline assembly) and/or the Night notice path in `advancePowerNight` using `uniqueNoticeId`. Reuse `powerExportQuoteCents` for the amount; never mint cash in the alert. Keep `enablingTool` consistent with the state-aware surface (`sell_power_export` when a meter exists, `settle_energy_contracts` otherwise).

**Regression scenarios.**
- **Positive:** with a positive meter and grid up, the observation/deadline slice contains one `power-export-settlement:<year>:<seq>` deadline naming `sell_power_export` and the derived credit; repeated Night ticks in the same year do not duplicate it (id dedupe).
- **Negative:** zero meter, already-settled sequence, or grid-down-with-meter produce no export-settlement deadline/alert (grid-down instead keeps the existing `GRID_DOWN`/`get_power_status` path); settlement clears the deadline.

---

## Resolved since prior audit (source-verified; do not re-report as open)

These items were open or ambiguous in earlier/companion audits and are verified fixed in current source. They are recorded here, not counted as open findings.

| Prior item | Current source evidence |
|---|---|
| F-PE-02 — status/observation omitted meter fields | `get_power_status` now publishes `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, `enablingTool:'settle_power_export'` (`tools/registry/operations.ts` L1018–1030); `observe-views.ts` L1790–1801 publishes `slices.energyExport`. |
| Double-credit of the same kWh | `settleEnergyContracts` credits only the 50% export share once per site-year behind `energy-settlement:` once key and calls `creditPowerExportMeter` once (`diversified-enterprises.ts` L906–910, L1011, L1062–1065); on-farm share is a separate cash leg. |
| Outage / `GRID_DOWN` gate | `settlePowerExport` refuses while `!gridUp` with meter intact (`power-system.ts` L659–669); `reportGridOutage`/`reportStormGridOutage`/`stormOutageDays` and Night `advancePowerNight` are live (`events.ts`, `automation.ts`). |
| Lien-release gate on export cash | `powerExportLienBlock` checks `lienSaleGuard` for `power_export` + every energy-site id and returns `SALE_REQUIRES_LIEN_RELEASE` / `release_lien` before any posting (`diversification.ts` L82–95, L117–123; code registered in `tools/tool-codes.ts#SALE_REQUIRES_LIEN_RELEASE`). |
| Caller-supplied kWh / price | Sale handlers echo them in `ignoredArgs` and `powerExportQuoteCents` reads the state meter (`diversification.ts` L104–107; `power-system.ts` L598–618); `settle_energy_contracts` takes no args. |
| Field-conversion / purchasable-meter claim | Withdrawn: `ENERGY_TECHNOLOGIES = ['solar','wind']` (`diversified-enterprises.ts` L79) and no purchasable meter asset exists. |
| Once-only export settlement / duplicate replay | `powerExportSettlementOnceKey` + `hasLedgerOnceKey` + sequence guard (`power-system.ts` L621–626, L673–692); meter cleared at settlement (L736). |

Back to the [pack index](README.md).
