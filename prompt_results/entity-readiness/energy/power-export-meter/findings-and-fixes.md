# Findings and fixes - power export meter

Evidence base: current source; no runtime probe was performed. Statuses re-derived from today's code.

## Open findings

### EN-PE-01 - The export receivable is not priced into NAV (Medium)

- **Where:** `src/farmbench/engine/scoring.ts#computeNav`/`#computeDetailedNav` (no meter bucket); meter state at `src/farmbench/engine/power-system.ts:28-53`, `:596-616`.
- **Symptom:** `exportMeterKwh x tariff` is guaranteed cash once the grid is up, but no NAV bucket prices `exportMeterKwh`, `exportedKwh` or the credit history. If the meter is unsettled at the horizon (or during a long outage), terminal NAV omits a real asset, in both holding and forced bases.
- **Why it matters:** scoring omits a relevant asset; the agent can end a season with earned but unscored value. Not a mint - an understatement.
- **Fix:** add a signed NAV sub-bucket (e.g. `powerExportReceivableCents`) priced from `round(exportMeterKwh) x catalogPowerPrices().exportCentsPerKwh`, neutral when absent, included in both bases, and reconciled in `get_nav_breakdown`; alternatively force settlement at terminal scoring before NAV is taken.
- **Regression:** positive - a farm with a 10,000 kWh meter scores 80,000c higher than the same farm with an empty meter, and settling moves value from the receivable bucket to cash with no net change; negative - a grid-down meter still prices (it is a claim) but cannot post cash, and a forged negative meter is rejected by the invariant.

### EN-PE-02 - No settlement prompt or deadline (Medium)

- **Where:** `src/farmbench/engine/power-system.ts#settlePowerExport`; callers (tool only); `operations.ts:921` (`settlementDueDay`).
- **Symptom:** A positive meter is settled only by an explicit second tool call. No Night pass settles it, no notice/alert fires, and `settlementDueDay: 365` is never enforced. The balance can stand for a whole run (and the observation slice is passive).
- **Why it matters:** half the entity's revenue can silently remain unrealized; the agent must remember a second step with no deadline signal.
- **Fix:** raise an actionable notice when `exportMeterKwh > 0` (naming `sell_power_export`, the tariff and the quoted credit) and again at year end; optionally settle automatically on the last Night of the year while the grid is up, under the existing once key.
- **Regression:** positive - a positive meter produces the notice with the enabling tool and clearing it after settlement; negative - a grid-down or empty meter produces no settlement and no cash.

### EN-PE-03 - Quote is published as payable while the grid is down (Low)

- **Where:** `powerExportQuoteCents` (`:596-616`); `settlePowerExport` grid gate (`:661-671`); `operations.ts:919`.
- **Symptom:** `exportQuote.creditCents` is returned regardless of grid state, but settlement refuses during an outage. `get_power_status` shows the quote without marking it unsettleable.
- **Fix:** add `settleable: power === undefined || power.gridUp` (or `reason: 'grid_down'`) to the quote/status, keeping the credit value.
- **Regression:** positive - during an outage the status shows the credit with `settleable: false`; negative - with the grid up it shows `settleable: true` and settlement succeeds.

### EN-PE-04 - Empty-meter codes differ between canonical and alias (Low)

- **Where:** `src/farmbench/tools/registry/diversification.ts:133-144`; `power-system.ts:695-704`.
- **Symptom:** canonical `sell_power_export` returns `NO_POWER_EXPORT`; alias `settle_power_export` maps it to `NOTHING_TO_SETTLE`. The canonical code does not say the meter is empty (no `reason`).
- **Fix:** return one code family with a `reason: 'meter_empty'` and `enablingTool`, keeping the alias data marker.
- **Regression:** positive - both names return the same code and reason; negative - a non-empty meter is unaffected.

### EN-PE-05 - Flattened status loses the export year and advertises the alias (Low)

- **Where:** `operations.ts:921-931`.
- **Symptom:** `lastExportDay` is published without `lastExportYearIndex` (the nested `power` record has both), so the history is ambiguous across a year boundary; `enablingTool` is the alias `settle_power_export` rather than the canonical `sell_power_export`.
- **Fix:** publish `lastExportYearIndex` beside the day and name the canonical tool (the alias remains callable).
- **Regression:** positive - status shows year+day and the canonical name; negative - no settlement amount changes.

### EN-PE-06 - Catalog price authority has no production caller (Low)

- **Where:** `power-system.ts#catalogPowerPrices` (`:68-86`); callers `:908`, `:969`, `:609`.
- **Symptom:** The catalog interface exists but every production call omits it, so the tariff is always the two defaults (8c/8c). A "catalog-backed" price cannot currently differ from the constants, and the below/above-floor *price* counterfactual can only be exercised by engine-level callers.
- **Fix:** thread a real power-price catalog into the tool/engine calls, or document the defaults as the only authority and drop the unused parameter.
- **Regression:** positive - a catalog-supplied export price changes the posted credit; negative - with no catalog the credit stays at 8c/kWh and the once key still prevents a second payment.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Double credit of the same kWh | Site-year once key on the upstream settlement + meter sequence + export once key (`power-system.ts:619-624`, `:672-694`). |
| Grid-down export paid | `GRID_DOWN` refusal regardless of a usable generator (`:661-671`). |
| Lien-blocked payout | `powerExportLienBlock` over `power_export` and every site id (`diversification.ts:82-95`). |
| Caller-supplied kWh/price | Echoed in `ignoredArgs`; quote reads the state meter (`:104-108`, `:125`). |
| Observation mislabel of digester revenue | `digesterAnnualRevenueCents` reads the installed record (`:526-527`). |

## Notes that are not defects

- The meter is deliberately not a purchased asset (`ENERGY_TECHNOLOGIES` has no meter), so the prompt's "field-conversion claim" is withdrawn.
- Crediting the meter during an outage while refusing settlement is correct: the receivable persists, cash does not mint.
- The power-continuity NAV bucket is opt-in with a live producer; it is not credited to the meter and default runs stay neutral.
