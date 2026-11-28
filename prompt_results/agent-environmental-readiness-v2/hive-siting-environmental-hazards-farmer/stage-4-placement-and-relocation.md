# Stage 4 — Placement and relocation (hive-siting hazards)

**Intent.** `manage_bees place`/`reposition` should move hives to a safer site with a real cost (`lat.md/compliance-trade.md`, `lat.md/community-welfare.md`).

**Source-verified [S].** `manageBeesPlace:58-256` and `manageBeesReposition:1100-1264` compute `hiveMoveStress` (`bees.ts:459`) and `repositionCost` (`apiary-quality.ts:595`), update `placement`/`placementFactor`/`placementConfigured`, and charge cost via ledger (`:1216-1223`). `upsertApiarySeam` (`registry-apiary-upkeep.ts:96-111`) merges seam patches over prior state.

**Runtime probe / fix verification [S].** `manageBeesReposition` now sets `siteKind: site` in `targetSeam` (`:1140`) and result (`:1249`) — the older "hazardous siteKind survives relocation" claim is **fixed** for this path. `manageBeesPlace:180-187` still builds the seam patch without `siteKind`, so a prior hazardous `siteKind` survives a new placement; `bees.ts:980-987` then assesses stale hazard.

**Findings.**
- **Medium (F41-02, partially resolved) [S]** — narrow to `manageBeesPlace`: overwrite/clear `siteKind` to the new placement when no caller value is supplied. **Fix:** mirror the reposition fix in `manageBeesPlace`.

**Resolved:** move cost and stress are real state mutations — confirmed live.
