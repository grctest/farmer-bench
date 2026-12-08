# Power export meter — individual-entity readiness audit

**Entity:** the grid-export meter (`POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8`, `ENERGY_GRID_EXPORT_SHARE = 0.5`).
**Prompt:** `prompts/plan-prompt/energy-04-power-export-meter.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source; `lat.md/` design docs; committed tests as artifacts (not executed). No runtime probe authorised or performed.
**Fixed persona record (declared, not executed):** seed `export-audit-0`, ruleset `standard`, opening scenario `standard` with an existing solar site and funded cash, horizon 365 days. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

The meter is real financial state: `settleEnergyContracts` credits 50% of metered kWh through `creditPowerExportMeter`, `powerExportQuoteCents` prices the balance at the engine tariff, `sell_power_export`/`settle_power_export` share one handler that posts cash once, and the lien gate and alias semantics are wired. It is not fully functional because the grid-down gate uses `powerAvailable` rather than `gridUp` (a generator lets a grid-down export pay), there is no alert or automatic settlement for a pending balance, the meter fields are not invariant-bounded, and a few discovery/readout paths point at the meter tool when no balance exists.

There is no "power export" field-conversion site and no purchasable meter asset: `ENERGY_TECHNOLOGIES` is only `['solar','wind']` and `INFRASTRUCTURE_ASSET_KINDS` has no meter. The prompt's withdrawn field-conversion claim is confirmed withdrawn (source-verified).

## Enhancement pass

**Verdict:** Partially functional -> Partially functional (unchanged; PE-01 remains a High, shared with EN-SOL-01/EN-WIN-01).

Counts: **6 confirmed / 0 corrected / 0 invalidated / 1 new**. All original findings (PE-01…PE-06) were re-derived from current source; line numbers drifted in places but every cited symbol still exists. New: NEW-01 (Low) - the `energyExport` observation slice is gated on the constant `digesterNavDeltaCents() > 0`, so it always advertises `settle_power_export`. No runtime probe was performed.

## Technical support vs economics (separately)

- **Technical support:** **Partially functional.** Quote, settlement, once-only posting, alias and lien gate exist; the outage gate and durability coverage are partial.
- **Economic viability:** **Bounded and derived, not established by this audit.** Export pays `meteredKWh × 0.5 × 8¢` from the upstream site settlement. Source arithmetic: 1,000 kWh metered export → 8,000¢. It is a share of a real site's output, not an independent profit centre, so entity profitability is not meaningful in isolation; no seeded result is claimed.

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and metering authority | Fully functional | source-verified |
| 2 | Meter crediting from upstream site | Fully functional | source-verified |
| 3 | Quote and price authority | Fully functional | source-verified |
| 4 | Settlement and once-only posting | Partially functional | source-verified |
| 5 | Enabling tools and phase gates | Partially functional | source-verified |
| 6 | Outage and grid interaction | Partially functional | source-verified |
| 7 | Observation and alerts | Partially functional | source-verified |
| 8 | Failure modes and recovery | Partially functional | source-verified |
| 9 | Profit, invariants and repeatability | Partially functional | source-verified |

## Top findings

1. **PE-01 (High)** `settlePowerExport` gates on `powerAvailable`, not a live grid; during an outage a usable automatic-transfer generator makes it true, so export cash posts while `gridUp === false`. `src/farmbench/engine/power-system.ts#settlePowerExport` (line 624), `#powerAvailable` (215-224).
2. **PE-02 (Medium)** A pending export balance has no alert, deadline or Night settlement; the agent must remember `sell_power_export`. `src/farmbench/engine/observe-alerts.ts` (no energy-export deadline), `#settlePowerExport` callers.
3. **PE-03 (Low)** Export meter fields (`exportMeterKwh`, `exportedKwh`, `exportCreditTotalCents`, `exportCreditSequence`, `lastExportSequence`) are not validated by `assertLeverageState`. `src/farmbench/engine/state/invariants-extra.ts` (350-363).
4. **PE-04 (Low)** The lien block runs before the balance check and returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` even when there is nothing to settle. `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (83-96), `settlePowerExportTool` (110-125).
5. **PE-05 (Low)** `get_power_status` always advertises `enablingTool: settle_power_export` (and the standalone-surplus advisory points there) even with no meter balance. `src/farmbench/tools/registry/operations.ts` (879-886).

## Files written

- `README.md`
- `stage-01-identity-and-metering-authority.md` … `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
