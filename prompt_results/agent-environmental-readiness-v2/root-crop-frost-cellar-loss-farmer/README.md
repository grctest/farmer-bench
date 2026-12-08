# Root-crop frost cellar-loss farmer - environmental readiness audit

Narrow lens: **sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root lots in storage.** This lens is about harvested inventory, not standing crops or work windows.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed** (no test/check/provider/dispatcher probe authorized). Evidence is source-verified plus committed docs.

## Overall verdict

**Partially functional.**

Enhancement pass: original verdict `Partially functional` -> enhanced verdict
`Partially functional` (unchanged). Counts after re-verification: confirmed 2,
corrected 1 (stage-5 Profit verdict overclaimed), invalidated 0, new 3.

- **Technical result:** the loop is implemented. `rootFrostExposureLossPct` derives a bounded one-night loss from the night minimum temperature and the protected-clamp flag (`crop-quality.ts:471-477`). The agronomy Night pass calls `applyRootFrostExposure`, which shrinks both `quantity` and `valueCents`, regrades the lot and accumulates `storageLossPct`, and emits a `ROOT_FROST_EXPOSURE` notice (`agronomy.ts:2146-2152`, `crop-quality.ts:480-534`). This is a real persisted mutation, not a notice-only seam. Protection is a paid persisted state (`protectClampLot`, `storage.ts:159-207`). One Medium seam: the frost notice points the agent at `configure_root_store`, which cannot set clamp protection.
- **Economic result:** unprotected root lots lose up to 5% of quantity and value per sub-zero night (only on nights when the seeded `frost` event is active - NEW-03), then decay further through the cellar condition and clamp-condition multipliers; a protected clamp skips the frost loss entirely. The regraded lot settles through the same grade/price path as any other lot. No fixed-seed NAV counterfactual was run.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2. Exposure | [stage-2-exposure.md](stage-2-exposure.md) | Fully functional |
| 3. Night writer | [stage-3-night-writer.md](stage-3-night-writer.md) | Fully functional |
| 4. Protection | [stage-4-protection.md](stage-4-protection.md) | Partially functional |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable |

## Findings and evidence

- [findings-and-fixes.md](findings-and-fixes.md) - 0 Critical, 0 High, 3 Medium, 2 Low.
- [verification.md](verification.md) - what was verified, what was not, rg queries, evidence summary.

## Design references

`lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Daily weather`, `lat.md/environmental-systems.md`.
