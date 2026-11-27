# Power needs a meter

**Verdict: ADVISORY-ONLY (pass).** `creditStandalonePowerSurplus` has no posting caller; cash reaches the farm only through metered export settlement.

## Design intent

[[lat.md/enterprise-economics.md#Final energy settlement guards]]: "`creditStandalonePowerSurplus` is explicitly advisory-only: it has no posting caller and reaches cash only through metered export." [[lat.md/land-water.md#Farm utilities]] covers the power seam.

## Source trace (source-verified)

- `src/farmbench/engine/power-system.ts:432` `creditStandalonePowerSurplus(...)` is the bounded helper.
- Repository-wide scan finds it only at its definition (`:432`) and in the tool description at `src/farmbench/tools/registry/diversification.ts:605`: "'creditStandalonePowerSurplus is a bounded helper with no public settlement tool; surplus is credited only through metered export settlement'".
- [[lat.md/enterprise-economics.md#Final energy settlement guards]] names `powerExportLienBlock` in `diversification.ts` as the gate for both export tools on lender lien release, returning `enablingTool: 'release_lien'` for blocked collateral.
- `src/farmbench/engine/scoring.ts:968` `scoreFarmRun` reads ledger/state buckets; no advisory-power bucket is summed.

## Observed state changes / rejection codes (source-derived)

- Calling the helper cannot post cash, receivables or NAV because no registered tool invokes it and no Night system calls it.
- Inflating a standalone surplus argument cannot bypass the export meter or the lien gate; the export tools derive settlement from persisted energy-site/meter state.
- Score effect: zero. A real metered export posts cash through the settlement tool and changes NAV through cash, which is the documented single authority.

## Assessment

Pass. No hidden credit. `needs runtime confirmation` only if an operator probe is desired; source is unambiguous on the absence of callers.
