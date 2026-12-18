# Stage 6 — Recovery and year boundary

**Verdict: partial.** A rejected stage is state-preserving and a second *year* settles cleanly through year-indexed once keys. A retire + rebuild on a **later day of the same year** reuses the digester id, escapes the settlement once key and duplicates the digestate lot id, which the invariant sweep then rejects.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|------|-----------------|---------------------|----------------|
| Id allocation | `nextDiversifiedAssetId(prefix, year, existing)` scans **live records only**; after `retire_enterprise target=digester` clears `digesters[]`, the next build reuses `DIGESTER-<year>-1`. No persisted high-water mark. | `diversified-enterprises.ts:529-542`; retirement `:1529-1535` | source-verified |
| Once-key escape | `diversifiedLifecycleKey = id:installYear-installDay:capitalCents`; `biogasSettlementOnceKey = biogas-settlement:<lifecycleKey>:<year>`. A rebuild on the **same day** still collides with the `digester-capital:`/`decommission-book:` once keys at `buildDigester` (`ALREADY_BUILT`). A rebuild on a **later day** D2≠D1 yields a fresh lifecycle key, escaping both the build replay guard and the settlement key; `lastSettledYearIndex` on the fresh digester is undefined, so a second cash posting and second digestate lot occur in the same year. | `diversified-enterprises.ts:491-493`, `:516-521`, `:1178-1186`, `:1272-1278`; `diversification.ts:706-714` | source-verified |
| Duplicate lot id | Second settlement mints `DIGESTATE-DIGESTER-<year>-1-<year>` again; the first lot still exists (not consumed) → `assertUniqueIds` throws `state contains duplicate inventory lot IDs`. | `diversified-enterprises.ts:1347`; `state/invariants.ts:1357-1377`; `dispatcher.ts:1618-1638` | source-verified |
| Outcome of duplicate | Dispatcher converts the invariant throw into `VALIDATION_ERROR` / `INVARIANT_VIOLATION` and does not commit the state: no actual money mint or persisted corruption, but the retire/rebuild recovery path is blocked and the second payment is never realized. | `dispatcher.ts:1626-1639` | source-verified |
| Second year (no retire) | Year 2: `lastSettledYearIndex` is year 1 and the once key carries year 2, so `settle_biogas_revenue` settles once for year 2; digestate lot id is `DIGESTATE-DIGESTER-<year1>-1-<year2>` — distinct. Chain repeats. | `diversified-enterprises.ts:1272-1278`, `:1347` | source-verified |
| No stranded cash on failed stage | All digester handlers return the original `state` on failure (tool forwards it); dispatcher invariant rejection likewise does not commit. | `diversification.ts:339-344`, `:358-359`, `:396-418`; `dispatcher.ts:1626-1639` | source-verified |
| Retirement affordability / discharge | `retireDiversifiedEnterprise` returns `INSUFFICIENT_FUNDS` unless `cash + disposalProceeds ≥ payable`; discharges each asset's own liability once behind `decommission-discharge:`; removes site/structure/field seam together. | `diversified-enterprises.ts:1407-1548`, `:500-505` | source-verified |
| No stranded nutrient credit | Same day/year repeat on a field refused with `ALREADY_APPLIED`; lot consumption pro-rates value and drops a zero lot. | `diversified-enterprises.ts:1569-1583`; `storage-logistics.ts:890-893` | source-verified |
| NAV durability across tick/phase/year | Structure resale, inventory lot value and `accounts_payable` are read by `computeNav` generically; no digester-specific year-boundary special case. | `scoring.ts:766-850`, `:1032` | source-verified |
| Observation of recoverability | `get_enterprise_status` reports `lastSettledYearIndex`, `digestateLots`, `condition` and enabling tool; no dedicated alert warns that retirement clears the digester while keeping digestate lots. | `diversification.ts:505-543` | source-verified |
| Guard paths fail safely | `SCALE_NOT_MET`, `INSUFFICIENT_FUNDS`, `ALREADY_BUILT`, `ALREADY_SETTLED`, `NO_DIGESTATE_INPUT`, `INVENTORY_SHORT`, `GRID_DOWN`, `SALE_REQUIRES_LIEN_RELEASE` all state-preserving. | `diversified-enterprises.ts:1128-1166`, `:1265-1278`, `:1556-1594`; `diversification.ts:117-142`, `:408-416` | source-verified |

## Evidence matrix

| Claim | Verdict | Evidence |
|-------|---------|----------|
| Failed stage leaves no stranded cash/lot/credit | Pass | state-preserving refusals; invariant rejection non-committing |
| Chain repeats once in a second year | Pass | year-indexed once keys and lot ids |
| Retire + rebuild in same year settles only once | **Fail (F-02)** | id reuse `:529-542`; lifecycle key includes install day `:491-493`; duplicate lot `:1347` |
| Duplicate id caught before commit | Pass (mitigates severity, not correctness) | `assertUniqueIds` + dispatcher sweep |
| Economically repeatable / viable | Not established | no runtime probe; advisory NAV delta ignores handling cost (F-08) |

## Resolved since prior audit

- The historical lead's F-02 ("retire + rebuild can settle twice in one year and duplicate the digestate lot id") is **still open** in current source. The shipped once-key discipline was improved for energy sites (`energy-settlement:`) and digesters (`biogas-settlement:`), but because the key embeds `installedDay` and ids come from live records only, the escape remains. No persisted sequence high-water mark exists (`nextDiversifiedAssetId:529-542`).
- The "10% decommission liability booked/read/discharged once" design in `lat.md/enterprise-economics.md#Energy lifecycle` is live (`decommission-book:` / `decommission-discharge:` once keys), so no stranded payable survives a normal retirement.

## Findings

F-02 (High). See [findings-and-fixes.md](findings-and-fixes.md).
