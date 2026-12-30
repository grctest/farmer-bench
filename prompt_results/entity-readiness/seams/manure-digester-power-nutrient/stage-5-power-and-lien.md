# Stage 5 — Power and lien

## Scope

Metered power export settles once at the state tariff and `lienSaleGuard` blocks that
settlement while the energy site is pledged, returning the release enabling tool.

## Public surface and registration

| Item | Value | Source |
|---|---|---|
| Tools | `sell_power_export` (canonical) and `settle_power_export` (second entry sharing one handler) | `tools/registry/diversification.ts:337-357` |
| Domain / phase | `markets` / `M/A/E` | `diversification.ts:339-341,351-353` |
| Input schema | `{ action, exportKwh, priceCents, tariffCentsPerKwh }`; caller price/kWh are echoed as `ignoredArgs` and never used | `input-schema-fallbacks.json`, `diversification.ts:131-134` |
| Alias marker | `aliasOf: 'sell_power_export'` / `canonicalTool` fields in the result | `diversification.ts:135-138` |

## Handler, lien gate and engine trace

- `settlePowerExportTool` (`diversification.ts:126-173`) computes the state quote
  (`powerExportQuoteCents`) and calls `powerExportLienBlock(state)` **before** the engine
  (`:136`).
- `powerExportLienBlock` (`diversification.ts:84-100`) runs `lienSaleGuard` on every
  converted energy-site id and returns the first blocked check's `reason` and
  `enablingTool` (dynamic: `pay_off_lien` before payoff, `release_lien` after; `lender.ts:924-939`).
- Blocked result: `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` and the quote,
  no state mutation (`:143-149`).
- Unblocked: `settlePowerExport(state, state.clock)` (`power-system.ts:741-866`).
- Engine preconditions: live grid (`GRID_DOWN` → tool maps to `PRECONDITION_FAILED`,
  `power-system.ts:768-778`); meter > 0 and credit > 0 (`NO_POWER_EXPORT`;
  `settle_power_export` maps to `NOTHING_TO_SETTLE`); once key
  `power-export-settlement:<year>:<creditSequence>` plus `lastExportSequence`
  (`:779-801`).
- Amount: `exportKwh = round(power.exportMeterKwh)`, tariff from catalog, credit
  `exportKwh × tariff` (`powerExportQuoteCents`, `:700-727`). No caller price or quantity
  is read.

## Ledger, state and NAV

- Ledger: cash debit / other_income credit `creditCents` behind the once key
  (`power-system.ts:812-825`).
- Persists `extendedSystems.power`: `exportMeterKwh: 0`, cumulative `exportedKwh`,
  `exportCreditCents/TotalCents`, `lastExportYearIndex/Day`, `lastExportSequence`.
- NAV: the unsettled meter credit is a receivable (`scoring.ts:890-894`,
  `exportReceivableCents = powerExportQuoteCents(state).creditCents`), so the cash posts
  once and the receivable clears in the same step.

## How this connects to the digester

The digester's biogas payment is flat cash and does **not** credit the power-export meter
(`settleBiogasRevenue` has no `creditPowerExportMeter` call). The exported share comes
from `settleEnergyContracts` on a converted energy site
(`diversified-enterprises.ts:energySettlementOnceKey`, `creditPowerExportMeter`). The
seam's "same lien gate" requirement is met by the shared `lienSaleGuard` on the pledged
energy-site structure; it is a parallel asset chain, not a digester output.

## Documented drift (Low)

- `lat.md/enterprise-economics.md#Final energy settlement guards` says the lien gate
  checks `lienSaleGuard` against `power_export` **and** every converted energy-site id.
  Current code deliberately checks only energy sites because `power_export` is not a
  pledgable structure (`diversification.ts:88-90`). The doc should be corrected.
- The same doc says the first blocked collateral returns `enablingTool: 'release_lien'`;
  the shared guard returns `pay_off_lien` until a payoff is posted, then `release_lien`.
  Code is correct; doc is stale.

## Stage evidence matrix

| Gate | Expected | Observed | Evidence |
|---|---|---|---|
| Exposed | one canonical export entry + alias | two entries share one handler | source-verified |
| Reachable | meter > 0, grid up, not already settled | yes; requires prior `settle_energy_contracts` | source-verified |
| Executed | quote from state, no caller price/kWh | yes; ignored args echoed | source-verified |
| Effective | cash posted once at state tariff | yes (`onceKey` + sequence) | source-verified |
| Lien gate | pledge blocks, enabling tool returned | yes; dynamic `pay_off_lien`/`release_lien` | source-verified |
| Observable | status surfaces export and gate | `get_power_status` / observation slice; `enablingTool` exposed | source-verified |
| Durable | once key + meter survives replay | yes | source-verified |

## Stage outcome

**Fully functional** (`source-verified`). The remaining items are documentation drift
only; runtime probe not performed.

