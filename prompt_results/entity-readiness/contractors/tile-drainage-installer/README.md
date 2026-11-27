# Audit index — `tiling` custom-hire service (tile drainage installation)

**Verdict: Partially functional.** The service is exposed, the 12-crew-day pool and week-38 peak are real, and a hire installs a durable drainage state (`tileInstalled`, `tile`) that survives ticks and drives trafficability, blowouts and outlet control. Two material divergences: (1) the advertised 12000¢/acre × (1+1.5×share²) curve capped at 30000¢ is **not used** — tiling is priced at a fixed `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM) = 95000¢/acre`; (2) the benefit is applied by `contractorTileInstallEffect` → `installTile`, not by `applyFieldOperationCompletion` as the prompt states. **Technical support:** partially present. **Economics:** real, but ~3–8× the advertised rate.

**Frame:** seed `farmbench`, `standard`, catalog opening, 365 days. Source-only; no dispatcher probe/test/check chain/provider.

| Stages | Files |
|---|---|
| 1–6 identity, effect, windows, booking, pricing, quality | `stage-1.md` … `stage-6.md` |
| 7–12 cancellation, interaction, settlement, standing, observation, profit | `stage-7.md` … `stage-12.md` |

Findings: `findings-and-fixes.md`. Method: `verification.md`. No source/test/config/catalog/`lat.md/` file was modified.
