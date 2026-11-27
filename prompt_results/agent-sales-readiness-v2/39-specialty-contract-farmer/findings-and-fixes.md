# Findings and fixes — specialty contract farmer (v2)

Original re-audit of the specialty-programme sales loop against current source. Every section-4 symbol and helper named by [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]] was opened and traced across `src/` and `tests/`; dispatcher registration, schema expressibility, identity evidence, settlement postings, NAV and committed artifacts were checked. Three fixed-seed probe attempts failed with shared-mount EIO before any tool call; no runtime result is fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | `sign_specialty_contract` (and other specialty tools) have no schema expressing `programmeId`/`distanceM`/`document`. | 6, 7 |
| F-02 | Medium | The committed `specialty_ip_malting_sale` scenario is a generic `sell_spot`; no artifact isolates a programme premium. | 8 |
| F-03 | Medium | Specialty settlement changes no buyer standing and creates no receivable or priced slot penalty. | 5, 8 |
| F-04 | Medium | Sign/file/sample/record_isolation levers absent from observation and the opportunity slice. | 1, 6 |
| F-05 | Low | `file_specialty_document` is a string-membership marker, not tied to persisted evidence; `record_isolation` distance is self-declared. | 3, 4 |
| F-06 | **Info (works)** | Terms, numeric premium, fail-closed gates, forged-mark rejection, discount clamp, downgrade pricing and cash posting are live. | 2–5, 8 |
| F-07 | Info (probe limitation) | Three `--seed 1` attempts aborted on 9p EIO while loading CLI command modules. | 7, 8 |
| F-08 | Low | Premium is an engine code table, not the catalog JSON described as the project data contract. | 2 |

---

## F-01 — Medium-High — the sign tool cannot name a programme through its schema

- **Evidence:** `sign_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:349-355`) has no hand-written `inputSchema`; `registry.ts:238-252` builds a fallback schema with `additionalProperties: false`, and `src/farmbench/tools/input-schema-fallbacks.ts:346+` (`COMMON_TOOL_ARG_KEYS`) contains no `programmeId`, `programme` or `program`. There is no per-tool fallback entry. The handler's `stringArgAny(input,'programmeId','programme','program')` (`:357-362`) can therefore only be reached by a caller that ignores the advertised schema; state-derived fallback (`:363-372`) requires identity already on a lot/field. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Effect:** a strict provider following the exported tool schema cannot start the persona's loop, because it cannot name the programme to sign.
- **Fix:** add hand-written closed schemas (or fallback entries) for `sign_specialty_contract`, `sample_lot`, `record_isolation`, `file_specialty_document` and `settle_specialty_contract` including `programmeId`, `distanceM`, `contractId`, `document` and `deliverySlot`; add a schema-coverage test over every argument key the handlers read.

## F-02 — Medium — committed specialty artifact is a generic spot sale

- **Evidence:** `docs/reference/scripted-year-baseline.json:145-173` labels `specialty_ip_malting_sale` `core: true`, but `src/farmbench/runner/scripted.ts:1083-1102` stages a lot with `specialtyIdentity` and calls `get_malting_n_guidance`, two `end_phase` calls and `sell_spot`; the baseline tool codes match (`:156-172`), as do `finalHash` and `targetValueFlowCents` with `pulse_grain_sale` (`:53,149,56,152`). No `settle_specialty_contract` call exists in either driver. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no committed fixed-seed proof that a programme premium reaches cash or NAV; the scenario name overstates the evidence.
- **Fix:** rewrite the scenario to sign, file, sample, verify gates and settle through `settle_specialty_contract`, then commit new cash/premium/hash deltas and a specialty-vs-generic counterfactual.

## F-03 — Medium — no standing or receivable effect at specialty settlement

- **Evidence:** `postSpecialtySettlement` (`markets-specialty.ts:1367-1436`) posts cash, consumes a slot (`directSales` counters at `:1415-1436`) but has no `recordSaleReputation` call and sets no `counterpartyScore` in the quote (`:1012-1035`). Spot and elevator paths do record reputation (`markets.ts`, `logistics.ts:1205`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Effect:** repeated conforming deliveries build no buyer relationship, missed slots cost nothing, and two of the four requested settlement sinks stay dark.
- **Fix:** call `recordSaleReputation(state, buyer, payableCents)`, feed the score into the quote and price missed slots/walk-ins through the existing delivery-window penalty helper; add a receivable for deferred payment if in scope.

## F-04 — Medium — enabling chain invisible to observation

- **Evidence:** `PROFIT_OPPORTUNITIES` has only `specialty_sale → settle_specialty_contract` (`src/farmbench/engine/profit-opportunities.ts:42-46`); no sign/file/sample/record_isolation rows exist. Observation carries capped `{id,tool,label,requires}` opportunities (`src/farmbench/engine/observe.ts:564,1243`) and no specialty block. `get_market_offers` appends advisory `specialtyContractDocs` rows (`tools/registry/observe.ts:114,1367-1370`).
- **Effect:** an observation-driven agent sees a terminal sell action without its prerequisites and may not see it at all when higher-relevance levers fill the slice.
- **Fix:** publish sign/file/sample/record_isolation levers with `enablingTool` and a per-lot gate view. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## F-05 — Low — paperwork and isolation evidence remain self-declared

- **Evidence:** `file_specialty_document` (`markets-specialty.ts:494-520`) checks only membership in `terms.documents` and appends the id string to `contract.documents`; `record_isolation` accepts caller `distanceM` (`:648-657`) and writes it to field/lot identity (`:672-676`). Identity gates themselves are fail-closed and state-derived (`src/farmbench/engine/specialty-contracts.ts:760-810`), so the two checks are parallel rather than one evidence chain.
- **Effect:** a forged isolation declaration can still pass the gate; filed documents do not prove the physical work happened.
- **Fix:** derive isolation from field state or an inspected record and mark caller distance ignored; tie evidence-bearing document ids to the persisted identity record (or label filing as paperwork only).

## F-06 — Info (verified working, no fix required)

- **Evidence / live-caller chains:** `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:584-693`) ← `specialtyProgrammeTerms`/`specialtyProgrammePremiumCentsPerBu` (`:696-719`) ← `markets-specialty.ts:448,1070-1073,696`. `identityPreservedSettlementCents` (`:318-337`) ← `markets-specialty.ts:1088-1095` → `postSpecialtySettlement` (`:1367-1402`) → cash/NAV. `specialtyIdentityGates` (`:760-810`) ← `markets-specialty.ts:606,961` with producers `sample_lot` (`:559-623`) and `record_isolation` (`:627-690`). `cleanoutComplete` (`:242-247`) uses `cleanoutEvidenceStatus` (`:227-239`) so a 0/0 log is `no_evidence`. Unbound forged marks are rejected (`SPECIALTY_PROGRAMME_REQUIRED` at `:922-936`) and caller booleans/premium/price/discount are ignored or clamped (`:1058-1085,1070-1073,1195-1222`; `specialty-contracts.ts:149-178`). `contaminationDowngrade` reaches the price (`:1003-1027`). All tools route (`registry.ts:148`). [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
- **Effect:** most v1 critical seams are genuinely fixed; residual debt is discovery, evidence quality, schema and settlement sinks.
- **Fix:** none; preserve these chains when addressing F-01–F-05.

## F-07 — Info (probe limitation)

- **Evidence:** three `--seed 1` attempts via `./node_modules/.bin/bun` (script twice, direct CLI once) each exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<leaderboard|report|verify-run>.ts"`; no tool call executed. No live model provider was invoked. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no runtime observation of a missing-document rejection, a forged-mark rejection or a conforming premium landing; all claims are source/test/artifact verified.
- **Fix:** re-run on a healthy mount or through an in-process dispatcher harness and commit the exact tool codes and `ignoredArgs`.

## F-08 — Low — premium is a code table, not catalog data

- **Evidence:** `SPECIALTY_PROGRAMME_TERMS` lives in `src/farmbench/engine/specialty-contracts.ts:584-693`, while `src/farmbench/catalog/data/realism/specialty_contracts.json` also exists; [[lat.md/catalog-domains#Catalog domains]] describes catalogs as the data contract for prices and terms. No loader ties the JSON to the engine table.
- **Effect:** an agent reading catalog data may see different programme terms than settlement actually uses.
- **Fix:** load the terms from the validated catalog or remove the unused catalog file; add a doc/test assertion that there is one authority.

## Resolved since v1

- **v1 F-01 (unbound settlement honours forged `passedSpec`/premium):** `SPECIALTY_PROGRAMME_REQUIRED` rejection (`markets-specialty.ts:922-936`), gate-derived `passedSpec` (`:987`), engine premium (`:1070-1073`) and `ignoredArgs` (`:1074-1085`).
- **v1 F-02 (negative caller discount mints cash):** `clampSpecialtyDiscountCents` (`specialty-contracts.ts:149-161`) used by `contractSettlementCents` (`:176`) and both settlement branches (`markets-specialty.ts:1057-1064,1212-1222`).
- **v1 F-03 (isolation gate fails open):** `specialtyIdentityGates` now requires a recorded distance (`specialty-contracts.ts:776-785`), `deriveIdentityRecord` no longer defaults it (`markets-specialty.ts:291-293,315-319`), and `record_isolation` is a producer (`:627-690`). Residual self-declaration is F-05.
- **v1 F-05 (failed gates downgrade instead of blocking):** `IDENTITY_GATES_FAILED` with `enablingTool: 'sample_lot'` (`markets-specialty.ts:963-978`); v1 F-04 (document gate optional) is now enforced for bound contracts (`:880-905`), though filing is still string-only (F-05).
- **v1 F-06 (premium not catalogue-derived):** numeric `premiumCentsPerBu` in terms (`specialty-contracts.ts:490-491,595,620,645,668,683`) consumed via `specialtyProgrammePremiumCentsPerBu` (`:709-719`).
- **v1 F-09 (contamination downgrade cosmetic):** the downgraded grade is passed into `settledLotPriceCents` (`markets-specialty.ts:1003-1027`).

## Recommended fix order

1. **F-01** — make the specialty tool schemas express their handler arguments; without this the loop cannot be started by a conforming provider.
2. **F-02** — replace the fake specialty scenario with a real settlement chain and counterfactual.
3. **F-03** — wire buyer standing/receivables so settlement has the promised observable effects.
4. **F-04** — publish the enabling chain in observation/opportunities.
5. **F-05, F-08** — make isolation/document evidence state-backed and unify the terms authority.
6. **F-07** — re-probe when the mount permits.
