# Findings and fixes — grain-bin dust-fire farmer

Severity-ranked from an original source re-analysis of the current tree. No runtime probes (`bun` unavailable); no live model provider used. Profit evidence is the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-51-01 | High | Sale regrade overwrites more severe `smoke_damaged` grade with `sample` (0.15 vs 0.35 dock) in both sale paths. | 6 |
| F-51-02 | Medium-High | Dust score still reuses the mycotoxin curve; sale/observation hardcode 20 °C, understating hot-bin risk. | 2, 5 |
| F-51-03 | Medium-High | No grain-safety driver/scenario/counterfactual; no fixed-seed payoff proof. | 7 |
| F-51-04 | Medium | `BIN_DUST_FIRE_LOSS` notice has no enabling tool; no proactive grain-safety alert in daily observation. | 1, 4, 6 |
| F-51-05 | Medium | Dust-fire loss magnitude uncalibrated/unreconciled (10% value + 35% grade + 2% bushels). | 4 |
| F-51-06 | Low | Two entry implementations score humidity differently — drift hazard. | 3 |

---

## F-51-01 — High — sale regrade undercuts smoke damage

- **Evidence:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:391-394` and `src/farmbench/tools/registry/logistics.ts:1046-1049` both set `effectiveGrade = suspect ? 'sample' : (lot.grade ?? 'US No. 1')`. `src/farmbench/engine/market-sale-paths.ts:34,36` prices `smoke_damaged` at 0.35 and `sample` at 0.15.
- **Why it blocks:** a lot that is both smoke-damaged and mycotoxin-suspect — exactly the hot/wet/burnt case — gets a smaller dock, so realised cash does not reflect the dust-fire consequence.
- **Fix:** compute the most severe grade from `GRADE_DISCOUNTS` in both paths and pass it to `settledLotPriceCents`; add a seed-1 test asserting the 35% dock for a lot satisfying both predicates.

## F-51-02 — Medium-High — risk model shared and temperature-blind at sale

- **Evidence:** `src/farmbench/engine/bin-entry.ts:45-59` builds `binDustFireRisk` from `mycotoxinRiskIndex` times a humidity scalar; `markets-tool-sell-spot.ts:386-389` and `observe-views.ts:340-344` hardcode 20 °C. `bin-entry.ts:51-55` defaults missing moisture/wet hours silently.
- **Why it blocks:** the agent cannot independently assess dust-fire vs mold risk, and a genuinely hot bin reads safe at sale — the decision point.
- **Fix:** persist lot grain temperature/humidity, use them at sale and in observation, split the curves, and expose `riskUnavailable` when probes are missing.

## F-51-03 — Medium-High — no grain-safety counterfactual

- **Evidence:** no `grain_safety`/`bin_entry` driver in `src/farmbench/runner/lifecycle-drivers.ts`, `scenario-library.ts` or `scripted.ts`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no bin lens; reference seed 1 `profitCents = -470673`.
- **Why it blocks:** no evidence the strategy is profitable or that a bin-safe agent beats a naive one.
- **Fix:** add a `grain_safety` lifecycle driver with safe/hot arms and publish a delivered-bushels and NAV band.

## F-51-04 — Medium — notice has no enabling tool / no proactive alert

- **Evidence:** `BIN_DUST_FIRE_LOSS` is absent from `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:1408-1435`); no `grainSafetyAlerts()` source exists in the alert assembly; `get_safety_status` filters to a fixed notice set (`tools/registry/observe.ts` keeps `SAFETY_INCIDENT` etc.).
- **Why it blocks:** an agent seeing the loss notice cannot discover the tool that would prevent a repeat.
- **Fix:** map `BIN_DUST_FIRE_LOSS` to `get_bin_safety_status` and add a `grainSafetyAlerts()` source with `enablingTool`.

## F-51-05 — Medium — uncalibrated, unreconciled loss magnitude

- **Evidence:** `src/farmbench/engine/bin-entry.ts:217-243` applies a 10% value cut, 2% bushel removal and `smoke_damaged` grade; `market-sale-paths.ts:34` adds a further 35% sale haircut. No incident is emitted and no reconciliation object records realised value.
- **Why it blocks:** dust fire is consequential but unauditable; the agent cannot predict or verify the cash impact.
- **Fix:** choose one authoritative dock, scale loss with risk above the threshold, emit a bounded dust-fire incident and a settlement reconciliation line.

## F-51-06 — Low — two entry implementations

- **Evidence:** `src/farmbench/tools/registry/operations.ts:457-529` calls the bin-entry helpers directly (RH defaults to 50), while `src/farmbench/tools/registry/storage.ts:382-388` delegates to `performBinEntry` (air/lot humidity).
- **Why it blocks:** the same entry can score differently by tool choice; future changes can drift.
- **Fix:** route `operations.ts` through `performBinEntry` as the single handler.

## Resolved since the prior audit

- Both entry paths now enforce the gate and record entries with risk/loss: `manage_storage enter_bin` delegates to `performBinEntry` (`storage.ts:382-388`; `bin-entry.ts:62-121`), and the dedicated `bin_entry` tool records on both outcomes (`operations.ts:457-529`). Old F-01 closed.
- Pre-entry risk is observable: `binDustRisk` in `buildObservation` (`observe-views.ts:1103-1118`) and the `get_bin_safety_status` tool (`bin-entry.ts#binSafetyStatus:124-170`). Old F-02 closed at the observation/tool level (see F-51-04).
- Dust score now uses humidity and lot/air temperature on the entry path (`bin-entry.ts:45-59,86-93`). Old F-03 partially closed (see F-51-02).
- Smoke_damaged is priced (`market-sale-paths.ts:34`) and `GRADE_MULTIPLIERS` derives from the discount table (`:209-217`). Old F-07 grade-table part closed.
- `wetBinSpoilageBu` is called by `grainNightShrinkLoss` (`drying.ts:255-299`), which is the single canonical night shrink used by `market-system.ts:320-325`. Old F-05 closed.
- Dust fire now removes bushels and sets `smoke_damaged` (`bin-entry.ts:218-242`). Old F-07 quantity part closed.

## Recommended fix order

1. F-51-01 — fix the sale regrade; this changes realised cash today.
2. F-51-02 — persist/use real bin temperature and humidity at sale and in observation.
3. F-51-04, F-51-05 — make the loss discoverable, bounded and reconciled.
4. F-51-03 — publish a bin-safe vs hot-bin counterfactual.
5. F-51-06 — unify the two entry handlers.
