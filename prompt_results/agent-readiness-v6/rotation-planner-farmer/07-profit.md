# Stage 7 — Profit (repeatability & settlement)

## Evidence matrix

| Gate | Path | Symbols | Class / verdict |
|---|---|---|---|
| Settled once | Work-order costs post in scheduler completion; harvest lot minted once via `harvestToInventory` (`harvest.ts:811`) with ceiling applied whole-field (`crop-completion-harvest.ts:597-602`); sale price authority `settledLotPriceCents` (grade ladder) — caller prices rejected on crop outlets traced | SV — pass whole-field; zone ceiling gap R-02 |
| NAV | `scoreFarmRun` (`scoring.ts`) values inventory/herd/land truth; plans never write NAV (assumption-only, Stage 2) | SV — pass |
| Durable | Histories bounded last-4-seasons survive year rollover by construction (`slice(-4)` writers); `assertFarmPlanState`/`assertTillageState` in hub (`invariants.ts:141,152`); zone histories invariant-checked in field-history bounds (`invariants-extra.ts:2036`) | SV — pass |
| Repeatable | Second season: history rows keyed by `yearIndex`, once-per-crop-year guards prevent repeat-cut double rows (`field-history.ts:82-89,444-468`); four-season bound means intervals >4yr are unrememberable (max published interval 3yr, `crop-quality.ts:1643-1659`, so bound ≥ intervals — arithmetic pass) | SV — pass in source |
| Economical | Diverse vs tight under same seed: penalty deltas are computable (refined clamp 0.72–1.05; ceiling −5/−10/−15%; acceptance floor 0.7) but no paired run was executed; R-01/R-02/R-05 mean the realized delta depends on path (whole-field vs zone, opt-in strict or not), so a single NAV delta would not generalize | **Not verifiable** |

## Trace

Terminal settlement is source-supported for whole-field crops: costs once,
lot once, graded price authority, NAV from persisted truth, year-boundary
history retention within the 4-season bound. Profitability of the rotation
persona is not: (1) no counterfactual run (hard constraint), (2) the two
High gaps change the sign/magnitude of the tight-rotation penalty depending
on surface, and (3) the committed reference driver losses
(`README.md:3`, committed-artifact) concern a different scripted strategy.
Any claim that planned rotation is profitable here would be unsupported.

**Stage verdict: Partially functional technically; economic viability
Not verifiable.** Runtime not re-probed.
