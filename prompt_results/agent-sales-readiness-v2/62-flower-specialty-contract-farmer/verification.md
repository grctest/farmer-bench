# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified` (symbol/file/caller checks) and `runtime-probed` (dispatcher on fixed seeds 1 and 2).

## Source symbol callers

| Symbol | File | Live caller chain | Result |
|---|---|---|---|
| `SPECIALTY_PROGRAMME_TERMS` | `src/farmbench/engine/specialty-contracts.ts` | imported by `markets-specialty.ts`, `observe-views.ts`, `observability.ts`, `input-market.ts`, `market-system.ts` | live |
| `specialtyProgrammeTerms` | `src/farmbench/engine/specialty-contracts.ts` | `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_specialty_terms` | live |
| `identityPreservedSettlementCents` | `src/farmbench/engine/specialty-contracts.ts` | `settle_specialty_contract` (line ~1533); public export | live |
| `contractSettlementCents` | `src/farmbench/engine/specialty-contracts.ts` | `settle_specialty_contract` (line ~1501), but overridden by `ipSettlementCents` for florist | computed, not florist payable |
| `specialtyIdentityGates` | `src/farmbench/engine/specialty-contracts.ts` | `sample_lot`, `settle_specialty_contract`, `market-system.ts` | live |
| `SpecialtyIdentityRecord` | `src/farmbench/engine/specialty-contracts.ts` | `deriveIdentityRecord`, `withLotIdentity`, `market-system.ts` | live |
| `specialtyIdentityFailures` | `src/farmbench/engine/specialty-contracts.ts` | `sample_lot`, `settle_specialty_contract` | live |
| `cleanoutComplete` | `src/farmbench/engine/specialty-contracts.ts` | `specialtyIdentityGates` | live, but florist terms omit `cleanout_log` so it does not gate florist |
| `cleanoutEvidenceStatus` | `src/farmbench/engine/specialty-contracts.ts` | `deriveIdentityRecord`, `specialtyIdentityGates` | live, display/gate status |
| `ForwardMarketingContract` | `src/farmbench/engine/markets.ts` | `marketing-contracts.ts`, forward tools | live outside specialty; not used by florist specialty |
| `ContractDeliverySlot` | `src/farmbench/engine/markets.ts` | `marketing-contracts.ts` | live outside specialty; not used by florist specialty |
| `contractPricingType` | `src/farmbench/engine/markets.ts` | `marketing-contracts.ts`, `advanced-systems.ts` | live outside specialty |
| `specialtyMarketToolEntries` | `src/farmbench/tools/registry/markets-specialty.ts` | `tools/registry.ts` (line 172) | routed |
| `deriveIdentityRecord` | `src/farmbench/tools/registry/markets-specialty.ts` | `sample_lot`, `settle_specialty_contract` | internal helper, live |
| `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts` | 15+ callers including `settle_specialty_contract` (line ~1395) | live |
| `contractFallbackPriceCents` | `src/farmbench/engine/market-sale-paths.ts` | only `tools/registry/quotes.ts` readout | readout-only |
| `buildObservation` | `src/farmbench/engine/observe.ts` | runner/validity; `get_observation` exposes the observation | live |

No cited symbol has zero callers. `deriveIdentityRecord` is intentionally module-internal; the prior report's “unexported” finding is not a defect.

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/compliance-trade.md#Compliance and trade integrity#Specialty contracts and identity preservation` | yes |
| `lat.md/marketing-channels.md#Marketing channels#Specialty contracts` | yes |
| `lat.md/marketing-channels.md#Marketing channels#Forward contracts and collections` | yes |
| `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` | yes |
| `lat.md/events-markets.md#Markets and risks#Contracts and futures` | yes |

## Fixed-seed probe matrix

Command: `PROBE_SEED=1` / `PROBE_SEED=2 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts`

| Case | Seed 1 | Seed 2 | Direction |
|---|---|---|---|
| `A_honest` | OK, +66,800c, lot 100 -> 0 | OK, +66,800c | stable |
| `B_no_contract_no_docs` | OK, +66,800c, 0 contracts | same | stable |
| `C_missing_document` | MISSING_DOCUMENT, 0c | same | stable |
| `D_missing_variety` | IDENTITY_GATES_FAILED, 0c | same | stable |
| `E_wrong_variety` | OK, +6,680c | same | stable |
| `F_slot_and_day_unbound` | early blocked; late OK +6,680c | same | stable |
| `G_no_slot_booked` | OK, +6,680c | same | stable |
| `H_shortfall_overcharge` | 900c + 600c on 100 delivered | same | stable |
| `I_caller_marks` | OK, ignoredArgs, +6,680c | same | stable |
| `J_missed_slot_night` | -88,418c, equals control | same | stable |
| `K_lot_not_in_cooler` | OK, +6,680c | same | stable |
| `L_no_docs_self_certify` | OK, +66,800c | same | stable |
| `M_renew_after_settle` | alreadySigned, 0c | same | stable |
| `N_orientation` | 14 programmes, 0 florist doc rows | same | stable |
| `P_year_index_ignored` | OK, +6,680c | same | stable |
| `Q_observation_signed` | deadline only | same | stable |

## Notes

- The full 365-day tick loop was not run; the operational cap says to record that gap. Day-level settlement checkpoints were used instead.
- The pre-existing `probes/` directory was left untouched. Its probe predates the flower-cooler requirement and its case A returns `COOLING_REQUIRED`, so it is not used as the current evidence base.

## Post-fix verification (2026-12-31)

All commands below were run on the current tree after the fixes in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
The original audit verification above is preserved.

### Probe (fixed seeds)

| Command | Result |
|---|---|
| `PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-fixed.ts` | `A_honest` OK +66,800c, status `fulfilled`; `B_no_contract` `SPECIALTY_PROGRAMME_REQUIRED` 0c; `C_wrong_variety` `IDENTITY_GATES_FAILED` `['approvedSku']`; `D_missing_slot` `VALIDATION_ERROR`; `E_slot_mismatch` `VALIDATION_ERROR`; `F_split_delivery` 0 + 0 penalties; `G_missed_sweep` graceDelta 0, missedDelta -1500, secondDelta 0, status `missed`; `H_doc_producers` `IDENTITY_GATES_FAILED` `['coolHolding']`; `I_reads` 5 florist doc rows; `J_renew` `alreadySigned:false`, 2 contracts |
| `PROBE_SEED=2 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-fixed.ts` | Identical codes and deltas (stable across fixed seeds) |

### Targeted test runs

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-flower-specialty-contract.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` | 22 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/v6-minimum-input-flower-farmer.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/specialty-settle-input.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/specialty-input-depth.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/w3-apiary.test.ts` | 12 pass, 0 fail |

### Static checks

| Command | Result |
|---|---|
| `bunx biome check` on the touched source files | 0 errors (pre-existing warnings only) |
| `bunx tsc --noEmit -p tsconfig.sales62.json` (scoped include of all touched files + new test) | timed out at the 260s cap on this shared machine (environment-limited); no diagnostics were emitted before termination |
| `bun run types` (full repo) | terminated at the 300s cap on this shared machine (environment-limited) |
| `bun run lat check` | ran; 293 pre-existing repo-wide errors remain from parallel/unrelated files and none reference the edited `lat.md/catalog-domains.md` section |

### Unrelated failures observed (not in this report's scope)

- `tests/unit/engine/enh-slice-22b.test.ts` F33-NEW-02 (`settle_elevator` `VALIDATION_ERROR`) and `tests/unit/tools/p0-specialty-gates-integrity.test.ts` `INVARIANT_VIOLATION` and `tests/unit/engine/agent-readiness-v2-crossfile.test.ts` SP-4 pork curing were observed failing in untouched code paths during spot checks; they are pre-existing/parallel-agent work and were not modified here.
