# Stage 1 - Identity, service ID and discovery

**Contract:** the `lenders.json` catalog names a primary and a secondary lender, while all real relationship state lives in `src/farmbench/engine/lender.ts`; `request_credit` and `financeCreditToolEntries`/`exportToolSchemas` expose the relationship without implying a provider identity the engine does not implement; the seven named credit tools are each provider-visible exactly once; the stub-versus-code gap is flagged rather than silently treated as a complete catalog identity.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog names two lenders | `src/farmbench/catalog/data/realism/lenders.json` (`primary.*` Heartland Ag Credit Union, `secondary.*` Prairie Production Credit Association, provenance `estimate/low`); `src/farmbench/catalog/finance.ts#parseLenderCatalog` builds one `NamedLender` per rule prefix | source-verified |
| Only the first lender is surfaced | `src/farmbench/catalog/finance.ts#namedLenderFromCatalog` returns `catalog?.lenders[0] ?? null`; its only caller is `src/farmbench/tools/registry/finance.ts#get_lender_status` (line 1507) | source-verified |
| Engine identity is code-driven, not catalog-driven | `get_lender_status` publishes `lenderIdentity.source: 'standalone_code_driven_lender'`, `namedCatalogProvider` from the catalog, and a notice that terms remain code-driven (`src/farmbench/tools/registry/finance.ts`, lines 1678-1695) | source-verified |
| Secondary lender is unused | no reader of `catalog.lenders[1]`; `namedLenderFromCatalog` is the only projection | source-verified |
| Three unbound identity spaces | catalog id `lender:heartland-ag-credit`; reputation key `LENDER_REPUTATION_KEY = 'lender'` (`src/farmbench/engine/reputation.ts:74`); advice source id `farm_lender` (`src/farmbench/engine/info-network.ts:93-101`) - no function maps one onto another | source-verified |
| Seven named credit tools registered once | `finance-credit.ts`: `request_credit` 174, `file_lender_package` 602, `record_credit_denial` 738, `pledge_collateral` 781, `release_lien` 898, `record_returned_payment` 1128, `clear_supplier_hold` 1210 | source-verified |
| Additional credit entries also registered | `pay_off_lien` 998, `record_warehouse_receipt` 1362, aliases `record_collateral_pledge` 1409 / `record_lien_release` 1421; `borrow_operating_line` (`finance.ts:367`), `request_emergency_micro` (`finance.ts:530`), `get_credit_status` (`finance.ts:1262`), `get_lender_status` (`finance.ts:1500`) | source-verified |
| No duplicate registration | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` is a frozen index that throws on duplicate names at module load; `TOOL_REGISTRY` is the stable-sorted `orderedTools` | source-verified |
| Provider-visible, no placeholder/shadow | `src/farmbench/tools/registry.ts#isAgentAdmitted` admits a tool unless `placeholder === true` or `agentSafe === false`; neither `finance.ts` nor `finance-credit.ts` sets either flag, and no entry declares `available`/`prerequisite` | source-verified |
| Exported schema admits handler arguments | `finance.ts`/`finance-credit.ts` entries reach `exportToolSchemas` via `TOOL_REGISTRY`; `request_credit` gets generated keys + `anyOf amountCents|amount` (`registry.ts:580`), `file_lender_package` declares `projectionArtifactId` through `schemaWithExtraArgs` | source-verified |
| Stub/code gap is disclosed, not hidden | the `get_lender_status` notice and `namedCatalogProvider` field; `lat.md/catalog.md` and `lat.md/catalog-domains.md` document the descriptive role | source-verified + committed-artifact |

## Trace

- **Public tool/action and exact schema:** `get_lender_status` (`finance#get_lender`, phase `*`, read-only), `get_credit_status` (`finance#get_credit`, phase `*`), `request_credit` (`finance#borrow_credit`, phase `M/A/E`), and the credit group entries listed above. `get_lender_status` accepts the `whatIf` override family in `LENDER_WHAT_IF_ARG_KEYS`; overrides are read only when `whatIf === true` (post-remediation L-3 behavior).
- **Registration and availability predicate:** all entries are unconditional members of `TOOL_REGISTRY` with no `available` predicate, no `prerequisite` domain and no placeholder flag; they appear whenever their phase allows.
- **Handler:** `financeCreditToolEntries` handlers (`finance-credit.ts`) and `financeToolEntries` handlers (`finance.ts`).
- **Engine mutation:** identity reads only; `get_lender_status` is a read.
- **Scheduler/Night caller:** none for identity.
- **Persisted state and invariants:** none beyond the `programsState.applications`/`funds` seam read by the status tools.
- **Observation/alert:** `src/farmbench/engine/observe.ts#lenderObservation` (lines 3954-4000) is emitted only when collateral is pledged, a covenant breach is open or a loan is defaulted; otherwise the lender block is absent.
- **Ledger/NAV settlement:** none.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#lenderStandingBand`, `#lenderReadoutExtras`; `src/farmbench/catalog/finance.ts#namedLenderFromCatalog`.
- **Evidence class:** source-verified; catalog and docs are committed-artifact.

## Assessment

Discovery is real but partial. The relationship is provider-visible and reachable: all named credit tools are registered exactly once and exported through the one schema surface, with no shadow or placeholder registration. The identity story is weaker:

1. The catalog carries two named lenders but the readout projects only the first (`namedLenderFromCatalog`), so the secondary counterparty is parsed, validated and never used.
2. No named provider authors terms. The engine keeps a single anonymous lender key (`'lender'`) and a separate advice source (`farm_lender`), neither bound to the catalog id. The readout does disclose this with `source: 'standalone_code_driven_lender'` and an explicit notice, so the gap is flagged rather than silently sold as a complete catalog identity.
3. The credit *tools* do not expose the relationship identity at all; only `get_lender_status` does.

## Findings

- LEND-11 (the D rating never reaches RESTRICTED) and LEND-A1 (advice source separate from the credit authority).
- Not a finding by itself: the two-lender catalog versus one anonymous engine identity is a documented descriptive gap; recorded here so the stage is not scored as a complete provider identity.
