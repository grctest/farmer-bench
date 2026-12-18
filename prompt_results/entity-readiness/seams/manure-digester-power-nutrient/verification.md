# Verification record — manure → digester → power → nutrient seam

## Analysis frame

- **Seed:** `3` (the published lens/counterfactual seed) — recorded as the analysis frame only. No dispatcher run was made, so no seed-specific runtime outcome is claimed.
- **Ruleset:** `realism_v1` (`run-config.ts:233`, the standard single realism mode).
- **Opening scenario:** default opening state (no opt-in transforms); 100-head gate used for source-derived arithmetic as the minimum qualifying herd.
- **Horizon:** 365 days / four phases.
- **Runtime probe:** **skipped**. The optional fixed-seed dispatcher probe was not authorized; no `bun test`, check chain, CI gate, live model provider or scripted run was executed. Committed artifacts (golden hashes, reference-year JSON, dated reports) are not treated as proof of current behavior.

## Evidence classes used

| Class | Use in this report |
|-------|--------------------|
| **source-verified** | Registry entries, handler bodies, engine gates, ledger keys, NAV buckets, invariants, observation publishers, gate callers — all read directly from current files. |
| **source-derived arithmetic** | F-01 cash delta (997,000c vs 1,000,000c published), F-02 duplicate-key reachability, F-03 kg/ha scaling, F-08 NAV delta = 0. Pure math over current constants; proves a mismatch/impossibility, not dispatcher success. |
| **committed-artifact** | Not used to establish current status; seed profitability references in docs noted only as historical context. |
| **historical** | Prior report in the target folder; used only to seed probes and to confirm "Resolved since prior audit" subsections. |
| **runtime-probed** | None. |

## Section 4 trace verification (symbol-by-symbol)

| Required symbol | Result | Current location / note |
|-----------------|--------|-------------------------|
| `TOOL_REGISTRY` | Verified, one entry per name | `tools/registry.ts:844-905`; uniqueness throw at `:908-917`; `diversificationToolEntries` spread at `:195` |
| `providerVisibleTools` / `exportToolSchemas` | Verified | `registry.ts:962-970`, `:1157-1200`; no `placeholder`/`agentSafe` flag on seam tools |
| `availableToolsForState` | Verified | `registry.ts:1054-1088`; seam tools appear in `M/A/E` with no hidden availability predicate |
| `validateToolArgs` / `normalizeToolArgKeys` | Verified | `runner/tool-validation.ts:252`; `tools/registry-types.ts:354`; `field_id`→`fieldId` alias at `:276` |
| `invokeTool` / `invokeToolCore` | Verified | `runner/dispatcher.ts:944`, `:1084-1203` (phase, admission, size, failure-key, schema guards); invariant sweep `:1618-1639` |
| `diversified-enterprises.ts#buildDigester` | Verified live | `:1123-1256` — herd, power, single-digester, funds, capital/decommission once keys |
| `diversified-enterprises.ts#settleBiogasRevenue` | Verified live | `:1259-1386` — flat revenue, once key, four postings, digestate lot; no day gate; net readout ignores digestate value |
| `diversified-enterprises.ts#applyDigestate` | Verified live | `:1551-1660` — consumes lot, writes N only via `applyNutrients`, acre-capped rate, no work order/gates |
| `diversified-enterprises.ts#digesterNavDeltaCents` | Verified live, equals 0 | `:1089-1096`; consumers at `:1135`, `:1245`, `observe-views.ts:1791` |
| `soil.ts#applyNutrients` | Verified single writer | `soil.ts:690-699` → `applyNutrientFlux` `:767`; accepts P/K but digestate passes only N |
| `lender.ts#lienSaleGuard` | Verified live | `lender.ts:844-849` → `lienSaleDecision:856-871`; enabling tool `pay_off_lien`/`release_lien` |
| `scoring.ts#computeNav` | Verified | `scoring.ts:1032`; raw sums `:766-850` — inventory `:771-779`, structures `:790-796`, obligations `:836-837`; structure basis `:431-437` |
| `power-system.ts#settlePowerExport` / `powerExportQuoteCents` | Verified live | `power-system.ts:632-720`, `:598-618`; once key `:621-626`; meter credit `:524-565` |
| `diversification.ts#powerExportLienBlock` | Verified, defect F-05 | `diversification.ts:82-95`; hardcoded `release_lien` at `:93` |
| `byproductSaleGate` callers | Verified all owned paths | `diversified-enterprises.ts:303-326`; `market-system.ts:1550-1560`; `market-channels.ts:476-488`; `markets-specialty.ts:908-921`; `markets.ts:972-985` → `market-sale-redirect.ts:22-56` |
| `consumeInventoryQuantity` | Verified single consumer writer | `storage-logistics.ts:873-917`, called at `diversified-enterprises.ts:1603-1607` |
| `assertStateInvariants` / `assertUniqueIds` | Verified | `state/invariants.ts:127-132`, `:1357-1377`; dispatcher call `dispatcher.ts:1618-1639` |

## Caller searches (no hidden or dead seam)

- `settleBiogasRevenue`, `buildDigester`, `applyDigestate`, `retireDiversifiedEnterprise`, `settleEnergyContracts`: only callers are `tools/registry/diversification.ts` (`:357`, `:332`, `:392`, `:707`, `:280`). No Night/scheduler auto-caller exists, consistent with the docs' tool-driven enterprise model; therefore "scheduler/Night actually runs" is N/A for these stages rather than a failure.
- `creditStandalonePowerSurplus` (`power-system.ts:589-595`) has no posting caller, matching `lat.md/enterprise-economics.md#Final energy settlement guards`; advisory-only, correctly labeled in `get_enterprise_status` (`diversification.ts:544-551`). Not a finding.
- `byproductSaleGate` has five live callers (above); no shadow registration.

## Changed-file scan from the prompt's "post-remediation" note

| File | Seam relevance | Result |
|------|----------------|--------|
| `engine/market-system.ts` | byproductSaleGate at `:1550-1560`; hardcoded `release_lien` at `:1568` | Gate live (resolved); enabling-tool drift noted out of scope (cross-cutting) |
| `engine/waste-system.ts#pollutionRiderPremiumCents` | no digester/digestate caller | no seam impact |
| `engine/events.ts#compoundLossFactor` | no digester/digestate caller | no seam impact |
| `engine/insurance-engine.ts`, `engine/credit.ts`, `engine/strip-trials.ts`, `engine/crop-zones.ts` | no direct digester/digestate/power-export caller | no seam impact |
| `engine/lender.ts` | lien gate shared by export tools | verified; enabling-tool mismatch lives in the tool layer (F-05) |

## What a source-only audit cannot establish

- That a fixed-seed 365-day dispatcher run reaches terminal state without harness faults (no probe run).
- That any particular seed is profitable, or that the digester chain is economically viable (F-08 advisory delta is 0; digestate handling costs are real cash debits).
- That a corrected handler would actually be admitted end to end by a live provider session. Source structure is necessary but not sufficient; all "Pass" verdicts are structural, not runtime-proven.

## Consistency checks on this report

- Stage verdicts: 1 Pass; 2–6 Partial. Overall verdict: **Partially functional**.
- Findings: High 3 (F-01, F-02, F-03), Medium 4 (F-04, F-05, F-07, F-09), Low 2 (F-06, F-08), Critical 0.
- Every finding has an exact file/symbol fix and a positive and negative regression scenario in [findings-and-fixes.md](findings-and-fixes.md).
- No source file, test, catalog, config or `lat.md/` doc was modified by this audit; only the nine markdown files in this folder were written.
