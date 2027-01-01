# Prompt: The malting barley settlement farmer

Runtime + source audit of `prompts/sales-prompts/40-malting-barley-settlement-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Implemented and verified (post-fix).** Every finding F-01–F-16 is enforced in the current tree and covered by fixed-seed seed-1 regression tests; the full 365-day season remains environment-limited (F-17) and is disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

### What is now enforced

- The malting premium is contract-only on both rails: `settle_specialty_contract` requires a signed contract bound to the lot and `settle_elevator` applies the malting increment only when a signed `malting_barley` contract exists with an open delivery window (`settle_elevator` otherwise pays the plain grade quote and reports `maltingEnablingTool: settle_specialty_contract`).
- The default certified `seed-barley` germinates at 96% (above the 95% malting gate) and caller `germinationPct`/`vigor`/`purity` claims on `order_input` are rejected at schema validation.
- Zoned barley fields record `field.proteinInputs` from the fertiliser pass, so nitrogen rate/timing moves harvest protein; with no recorded program the harvest falls back to soil N; prior-year programs are cleared at harvest/termination and ignored by the year-dated writer.
- `get_malting_n_guidance` accepts `fieldId`/`soilNSupplyLbAc`/`nitrogenTiming`/`seedLotId` and publishes the 95% germination target plus a pass/fail flag.
- `get_quality_schedule`, `get_specialty_terms` and the new `get_specialty_contract_status` tool publish the 40 c/bu feed discount, the spec band, document status, delivery window and a malting claim preview.
- Settlement responses report the paid per-bushel price, `contractPriceCentsPerBu`, the out-of-spec `maltingReason`, and `settlementCents` equal to `payableCents`.
- `valueFactor` produces an in-band protein cash gradient through the shared `maltingBarleyPriceAdjustment`, and `sell_spot` pays the malting premium so the advertised `enablingTool` resolves to a paying tool.
- `get_observation` ranks harvested grain ahead of starter consumables, publishes `saleableLotsDropped`, and exposes `identityPreserved` under `sales.credentials.identityPreserved`.

### Original audit verdict (2026-12-29, retained)

**Partially working — the spec-driven malting price is real and settles to cash on the contract path, but the spec gate is not the only way to claim the premium and the shipped default farm cannot reach an in-spec malting lot.**

- **Works:** `maltingBarleyQuality` computes the grade from persisted protein, moisture, germination and DON state; `maltingContractClaimStatus` gates the contract claim (`MALTING_SPEC_REQUIRED` on a missing spec, `maltingSpecsMet: false` out of band); `maltingBarleySettlementCents` pays `market + 150 c/bu` in spec and `feed quote − 40 c/bu` out of spec; the constants `MALTING_PREMIUM_CENTS_PER_BU` (150) and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` (40) are consumed by live payments in both settlement paths; caller price/protein/moisture/germination marks are rejected or echoed in `ignoredArgs`; a signed contract without its five documents fails with `MISSING_DOCUMENT` naming `file_specialty_document`; the tool roles (`sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms`, `settle_specialty_contract`) are registered and routed.
- **Broken / misleading:** a feed-grade, out-of-spec barley lot carrying a `sample_lot`-stamped `malting_barley` identity settles through the generic IP branch with the 150 c/bu premium and **no signed contract** (seed-1 probe: 546,000c for 1,000 bu); `settle_elevator` pays the same premium on **any** malting/feed barley lot with no contract, no documents, no identity gates and no delivery window (probe: 600,000c, `maltingApplied: true`); the default certified `seed-barley` has 92% germination, below the 95% malting gate, so a correctly managed crop grades feed, while `order_input` accepts a caller `germinationPct: 99`; on the default 2-zone farm the nitrogen program is never recorded into `field.proteinInputs` and zoned harvest reads only zone soil N, so N management cannot move protein; `get_malting_n_guidance` rejects every argument (no input schema) and defaults to 20 lb/ac soil N; `get_field_status` returns `projectedGrainProteinPct: null` for zoned fields; `get_quality_schedule` advertises `enablingTool: "sell_spot"` for the 150 premium but `sell_spot` does not pay it (probe: 450 c/bu); observation drops the harvested barley lot from `saleableLots` and prunes `identityPreserved`; the settlement response drops the out-of-spec `reason` and shows an unpairable `maltingPriceCentsPerBu`; the delivery-window gate ignores the contract's delivery year.
- **Blocker:** a full fixed-seed 365-day dispatcher season was not completed. Measured engine cost was ~1.2–1.5 s/tick (20 ticks = 24 s, 40 ticks = 61 s), so 1,460 ticks is ~30–37 minutes. The malting settlement loop was exercised on fixed-seed staged states at day 1 and day 250 instead; the shortfall is disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Evidence classes

- `source-verified` — file/symbol existence and live-caller chain traced in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes recorded in [verification.md](verification.md) and [07-probe.md](07-probe.md).

## Report contents

- [01-orientation.md](01-orientation.md) — observation and quality reads
- [02-quality.md](02-quality.md) — quality computed from real crop state
- [03-premium-constants.md](03-premium-constants.md) — premium and feed-discount constants
- [04-settlement.md](04-settlement.md) — contract vs feed settlement
- [05-claim-status.md](05-claim-status.md) — claim gating and readable reasons
- [06-rotation-memory.md](06-rotation-memory.md) — nitrogen/timing quality memory
- [07-probe.md](07-probe.md) — seed-1 in-spec vs out-of-spec probe
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, NAV and season evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — symbols, callers and probe transcripts
- [probes/malting-probe.ts](probes/malting-probe.ts) — the fixed-seed probe script

## Key evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 6 checked, 0 missing, 0 uncalled |
| `maltingBarleySettlementCents` live callers | `markets-specialty.ts:1700`, `logistics.ts:1980` |
| `maltingContractClaimStatus` live callers | `markets-specialty.ts:1613`, `logistics.ts:1963` |
| `maltingBarleyQuality` live callers | `specialty-contracts.ts:495`, `crop-completion-harvest.ts:410`, `crop-quality.ts:2571` |
| In-spec contract settlement | probe: 600,000c cash for 1,000 bu (600 c/bu) |
| Out-of-spec contract settlement | probe: 356,000c cash for 1,000 bu (356 c/bu) |
| Caller price rejection | probe: cash unchanged at 600,000c; all marks in `ignoredArgs` |
| Premium without a signed contract | probe: 546,000c on a feed lot via generic IP branch |
| Elevator premium without contract | probe: 600,000c, `maltingApplied: true` |
| Default seed germination | probe: 92% (below 95% malting gate); 99% when caller supplies |
| Full 365-day season | not completed (tick-cost blocker) |

No tests, source files, catalogs, config or `lat.md/` documents were modified.
