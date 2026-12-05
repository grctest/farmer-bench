# Verification — dairy cull & replacement (prompt 72)

Method: source-first. **No bash, tests, lint/typecheck, `lat check`, scripts,
providers, or dispatcher probes were run.** Tools: read/glob/grep/lat_locate
only (`lat_locate` returned no matches; direct reads used).
**Runtime-probed: none** — including the DC-04 duplicate-id trigger, which is
deterministic from source (restarting id sequence + no append guard +
uniqueness invariant) but was not executed.

## Documents read
- Prompt 72 in full; root `README.md`, `CHANGELOG.md`.
- In depth: `lat.md/livestock-systems.md` (Genetics and breeding l.9,
  Movement/processing/reportables l.95-115 incl. welfare-floor claim l.107,
  Housing l.85), `lat.md/livestock.md` (Herds, Detail levels, Dairy),
  `lat.md/finance.md` (Ledger; Credit and debt for replacement cash),
  `lat.md/tool-domains.md` (Registry groups, Schema fallbacks, Argument
  normalization); heading-inventoried the other §1 files
  (`enterprise-economics.md`, `events-markets.md`, `state-seams.md`,
  `invariants.md`, `simulation.md`, `scoring.md`, `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md`).
- `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md` do not exist in this
  checkout (stale prompt §1 references; noted in all three verifications).

## Source verified
- Spine: `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`,
  `fallbackArgKeysFor`, `normalizeToolArgKeys`, `validateToolArgs`,
  `invokeToolCore`; duplicate-name guard at registry construction.
- Cull economics: `cullValueCents`, `defaultCullPriceCentsPerHead`,
  `DEFAULT_CULL_WEIGHT_KG`, `cullClassForHerd`, `cullPriceCurve`,
  `shouldDryOff` (71), `cullQuoteForHerd`, `procedureAdjustedSaleCents`
  (live callers confirmed), `SalesCullObservation` producer.
- Gates: `livestockSaleGate` (full read), `arrivalStandstill`,
  `checkLivestockSaleAllowed`, `saleGateForHerd`, lot food-safety block;
  all five outlet families grep-verified as gate callers.
- Processing/auction: `auctionFeeSchedule`, `AUCTION_BID_SPREAD_FRACTION`
  (via `auctionSpreadFractionForState`), `processorDeliverySlots`,
  `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (via capacity helper),
  `processorPickupFromSale` (live caller in sales), `manageLivestockDepth`,
  `settleDueProcessing` Night caller (`market-system.ts:429`).
- Replacement/housing: `buyLivestock` (full read), `purchaseLactationDay`,
  catalog dairy price/age (`animals.json`), `HOUSING_KINDS/HOUSING_FULL/
  checkHousingCapacity`, `HERD_HOUSING_CAPS`, `replacementRate`,
  `replacementTargetForHerd` (live callers `depth:827`, `foundation:419` —
  DC-02 resolved), `removeHeadAndValue`, `appendGeneticsRecord` + genetics
  uniqueness invariant.

## Not verified / not run
- No seeded buy→standstill→cull→replace run; DC-01/DC-03/DC-04 magnitudes at
  runtime, slot-capacity behaviour under load, and receivable settlement
  timing are source-derived only.
- `input-schema-fallbacks.json` minified lines exceed read limits; schema
  membership argued from construction code.
- Prior audit folders were not used as evidence (source-first per prompt).

Future probe context: `--seed 1`, single `realism_v1` baseline, individual
detail, 365 days — recorded, not executed.
