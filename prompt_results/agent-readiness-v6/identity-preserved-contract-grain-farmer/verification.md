# Verification — identity-preserved / malting-barley contract grain farmer

**Run context:** seed = not re-probed; rulesetId = not re-probed; opening scenario id = not re-probed; horizon = 365 days. Source-only audit. No test command, no CI, no live model/provider call. No fixed-seed dispatcher probe was run; runtime behavior was **not re-probed** (operator constrained). All claims are `source-verified` unless labelled `committed-artifact` or `historical`.

## 1. Method

1. Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md` as the implementation map. No `plans/`/`deferred/` used.
2. Started at `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeToolCore` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Searched live callers of every named helper (see search ledger below). Helper existence was never counted as settlement.
4. Derived findings before consulting prior artifacts; no `agent-readiness*/`, `code-quality*/` or sales/environmental audit was used to establish status. The target folder was empty, so no prior report was overwritten.

## 2. Search ledger (exact queries → conclusion)

| Query | Result | Conclusion |
|---|---|---|
| `specialtyContractDeadlines\|namedDeadlines` in `src/` | `specialtyContractDeadlines` def only (`markets-specialty.ts:98`); `namedDeadlines` def (`observe-alerts.ts:590`) + call (`observe-views.ts:5109,361`) | F25-01: dead helper confirmed; deadline wall fixed via `namedDeadlines` |
| `identityPreservedSettlementCents\|maltingBarleySettlementCents\|cleanoutComplete\|ipPremiumCents\|failedLotPriceCents\|stewardshipAudit\|specialtyIdentityGates` in `src/` | Live callers: `markets-specialty.ts` (settle/sample), `market-system.ts:1599` (Night limit fill), `logistics.ts:1850` (malting revenue), `inputs.ts:541` (relicense fine), `crop-operations.ts`/`crop-completion-harvest.ts` (protein). Also public/engine re-exports and manifest (no settlement) | Settlement helpers are live, not dead; `ipPremiumCents`/`cleanoutComplete` are consumed indirectly via `identityPreservedSettlementCents`/`specialtyIdentityGates` |
| `get_malting_n_guidance\|record_isolation\|sample_lot\|get_specialty_terms\|settle_specialty_contract\|sign_specialty_contract\|file_specialty_document` in `src/` | Single registry entry each in `markets-specialty.ts`/`observability.ts`; aliases hinted from `observe-alerts`, `profit-opportunities`, `food-safety`, scheduler/UI; no duplicate registration | Exposed exactly once |
| `refugeOrderGate\|seedOrderRefugeCheck\|deliverDueInputOrders\|requireSeedInventoryForPlantOrder` in `input-market.ts` | All defined with live callers (inputs registry, `placeInputOrder`, scheduler, observation) | Seed chain wired |
| `programmeIdForContract\|seedSkuGateMet` in `src/` | Callers in `registry-work-order-planting.ts:1312,1319,2088,2094`, `registry-work-order-activation.ts:673-674`, public/observation projections | Planting SKU gate live |
| `proteinPct\|malting\|harvestReport` in `crop-completion-harvest.ts` | Protein/grade stamping at `:967-1007,1446-1499` | Malting spec persisted at harvest |
| `specialtyIdentity\|IDENTITY_GATES_FAILED\|identityGates` under `src/farmbench/tools/` | Only `markets-specialty.ts`, `registry-work-order-planting.ts`, `registry/inputs.ts` | F25-02 confirmed: sell_spot/settle_elevator/sell_direct have no identity gate |
| `applyDeliveryWindowMisses\|specialty` in `market-system.ts` | Miss sweep at `:1023-1117` filters on `quantity`; specialty identity gate at `:1599` is inside `limitOrderFillHandling` (`:1495`) | F25-03 confirmed: specialty delivery rows skipped by miss sweep |
| `MALTING_PREMIUM_CENTS_PER_BU\|MALTING_FEED_DISCOUNT_CENTS_PER_BU\|MAX_IP_PREMIUM_CENTS_PER_BU` | `market-sale-paths.ts:721-723` = 150 / 40 / 500 | Premium mechanics source-verified; economics not computed |
| `publishedTestWeightBandForCrop\|hasWarehouseReceipt` | `crop-quality.ts:2669`; `lender.ts` (prompt note) | New symbols exist; no verdict change |
| `signedSpecialtyContracts\|specialtyContract` in `scoring.ts` | 0 matches | Signed contracts are records, not NAV assets; no phantom NAV |
| `status: 'cancelled'\|signedSpecialtyContracts` in `src/farmbench` | No specialty-contract cancellation writer; seam writes only in `markets-specialty.ts` | F25-03: no Night cancellation path |

## 3. Boundary checks (prompt §4)

| Check | Result | Evidence |
|---|---|---|
| Caller-trusted economics | **Pass** for specialty settlement | `markets-specialty.ts:1252-1374,1511-1524` ignores/echoes `priceCentsPerUnit`, `discountCents` clamped, `passedSpec`/`ipPremiumCentsPerBu`/grade/variety echoed; `tool-validation.ts:97-116` attestation echo; `settledLotPriceCents` prices from persisted lot truth |
| Caller-trusted identity labels | **Pass** for `settle_specialty_contract` | `deriveIdentityRecord` never reads caller booleans/variety (`:304-308,1360-1374`); `record_isolation`/`sample_lot` persist engine-derived evidence |
| **Sale-outlet parity** | **Fail (F25-02)** | Only specialty tool + Night limit fills check identity gates; see search ledger |
| Unit / quantity integrity | **Pass** | `placeInputOrder` quantity safe integer; `requireSeedInventoryForPlantOrder` whole units; `settle_specialty_contract` `quantity = min(requested, lot.quantity)`; `sellSpotLot` rejects count/bushel fractional sales (`marketing-channels.md:127-137`); oilseed lb-to-bu premium conversion (`:1348-1358`) |
| Duplicate IDs / registrations | **Pass** | Frozen `TOOL_BY_NAME` throws on duplicate at load (`tools.md:15`); `MAX_SIGNED_SPECIALTY_CONTRACTS = 12` and `SPEC-<year>-<day>-<programme>-<n>` id; invariant rejects duplicate contract ids (`invariants-extra.ts:3289`) |
| Phase / horizon boundaries | **Pass** | Specialty tools M/A/E or `*`; `invokeToolCore` night-interactive gate (`:1242-1262`), horizon hold on `end_phase`/`advance_one_day` (`:1397-1473`), `clampSleepToHorizon` |
| Persistence across tick/year | **Pass (static)** | Identity on field/inventory seams; signed contracts on `extendedSystems`; harvest summaries retain four years; no rollover code clears these seams |
| Rejection / retry / recovery | **Pass** with specific codes: `UNKNOWN_PROGRAMME→get_specialty_terms`, `UNKNOWN_CONTRACT→sign_specialty_contract`, `MISSING_DOCUMENT→file_specialty_document`, `IDENTITY_GATES_FAILED→sample_lot`, `INSUFFICIENT_INVENTORY→order_input`, `PLANTING_BLOCKED→relicense_seed/order_input`, `REFUGE_REQUIRED/SHORTFALL→order_input`; all non-destructive |
| Fixed-seed 365-day terminal run | **Not re-probed** | Operator forbade tests; no dispatcher session created; no `runtime-probed` claim |

## 4. Evidence classes by stage

| Stage | Primary class | Notable committed artifacts |
|---|---|---|
| 1 Orientation | source-verified | `input-schema-fallbacks.json` key sets (read, not executed) |
| 2 Contracting | source-verified | generated schema for sign/file tools |
| 3 Seed | source-verified | `input-schema-fallbacks.json` `order_input` (65 keys) |
| 4 Production | source-verified | `barleyProteinPctFromNitrogen` / `maltingBarleyQuality` constants |
| 5 Harvest/identity | source-verified | — |
| 6 Settlement | source-verified | `input-schema-fallbacks.json` `settle_specialty_contract` (53 keys) |
| 7 Profit | source-verified + committed-artifact for reference baseline | `docs/reference/scripted-year-baseline.json` (generic, not persona) |

No stage received a `runtime-probed` classification.

## 5. Resolved since prior audit

- **F25-01 core deadline gap: fixed (source-verified).** `namedDeadlines` (`observe-alerts.ts:590-672`) now scans signed specialty contracts and pushes `specialty:delivery:<id>` with kind `specialty_delivery`, `amountCents: null` and `enablingTool: 'settle_specialty_contract'`; the push path validates the enabling tool against the live registry (`:612-624`). This directly matches the prompt's "Resolved since audit" note.
- **F25-01 narrowed residual: open (source-verified).** `specialtyContractDeadlines` (`markets-specialty.ts:98-122`) still has zero callers — kept as F25-01 at Medium.
- **New/relevant symbols and changed files from the prompt notes re-derived, not assumed.** `publishedTestWeightBandForCrop` (`crop-quality.ts:2669`, callers at `:2713,2734`; harvest completion instead uses `grainTestWeightBand` at `crop-completion-harvest.ts:1383`), `hasWarehouseReceipt` (`lender.ts:169`, callers at `:190,243,730`), and the four changed files were individually read; no status was inherited from a prior report.

## 6. Limitations

- No test command, CI, or live provider was invoked; no committed artifact was regenerated.
- Source arithmetic proves the premium/fee constants and the wiring, but cannot prove a dispatcher path succeeds or that the persona is profitable; economics = Not verifiable.
- `lat.md` docs are treated as intent only; where they conflict with current source (e.g., "every sale outlet enforces the same gates"), the source finding F25-02 governs.
