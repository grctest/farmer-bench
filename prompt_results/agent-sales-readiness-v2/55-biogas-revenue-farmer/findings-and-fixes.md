# Findings and fixes - biogas revenue

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F55-1 - Biogas revenue is flat and decoupled from herd and power after construction
- `src/farmbench/engine/diversified-enterprises.ts#buildDigester` gates on head (`DIGESTER_MIN_HEAD = 100`, `:1071`) and `powerAvailable` (`:1083`) only at build.
- `#settleBiogasRevenue` (`:1202-1329`) pays `digester.annualRevenueCents` (`DIGESTER_ANNUAL_REVENUE_CENTS = 1_000_000`) and reports `BIOGAS_REVENUE_IS_FLAT = true`; `head` only changes digestate kg (`:1222-1225`); no manure/feedstock is debited.
- Fix: apply a bounded head/power factor at settlement and debit a manure pool, or state explicitly in the tool description that the digester is a fixed-rent asset with build-time gates.

### F55-2 - Reported revenue omits a cash leg
- `settleBiogasRevenue` posts digestate value from `cash` to `fertilizer` (`:1261-1277`) but returns `revenueCents = annualRevenueCents - digestateCostCents` (`:1293`). Actual cash delta is `annualRevenue - digestateValue - digestateCost`.
- Fix: report `cashDeltaCents` including every posted leg (or make the digestate value booking non-cash).

### F55-3 - Digester structure can be sold while the digester keeps earning
- `src/farmbench/tools/registry/structures.ts#structureInUse` (`:55-140`) does not recognise digester structure ids; `sell_structure` realises the 60% resale, `settle_biogas_revenue` keeps paying, and the decommission payable stays.
- Fix: refuse `sell_structure` for ids in `diversified.digesters` (and `energySites`), `enablingTool: 'retire_enterprise'`.

## Low

### F55-4 - Digestate N content is an untagged literal
- `applyDigestate` (`:1571`) uses `appliedKg * 0.075` with no provisional register/source row.
- Fix: publish it from the digestate profile with provenance tags.

## Passing checks (no finding)

- Herd and power gates refuse the build with enabling tools (`:1071-1093`).
- Annual revenue settles once per year to cash (`:1215-1243`).
- Digestate is a real inventory lot consumed on application with a real soil-N write (`:1494-1590`).
- Resale share is applied at retirement and the payable is discharged once (`:1350-1445`).
- No price arguments on the digester tools; the engine owns the numbers.
