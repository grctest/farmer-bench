# Stage 1 - Orientation

**Prompt question (section 3.1).** Do `buildObservation`, programme reads and contract reads expose florist programme terms, required documents, identity/variety requirements, delivery slots and settlement status *before* a delivery is attempted?

**Verdict: works, partial.** Terms, slots and the delivery deadline are readable. There is no contract read at all, and the one observation table that lists programme documents omits the florist programme.

**Probe command** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts N_orientation
```

**Observed ledger delta:** none - the case only calls read tools (`get_specialty_terms`, `get_market_offers`), which return state unchanged.

```
N_orientation {... "floristListed":true,"floristUnit":"bunch","floristDeliverySlots":["morning","afternoon"],"floristShortfallCentsPerUnit":15,"floristDocuments":["grade_certificate","variety_record","delivery_slot","cool_holding_log"],"floristDocRowsPublished":0,"programmesWithDocRows":["ip_corn","ip_soybean","malting_barley"]}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `get_specialty_terms` | `src/farmbench/tools/registry/markets-specialty.ts:761` | Registered through `specialtyMarketToolEntries` (`markets-specialty.ts:364`) in `src/farmbench/tools/registry.ts:84,171`; dispatcher `invokeTool` (`runner/dispatcher.ts`). Reads `specialtyProgrammeTerms` (`specialty-contracts.ts:1032`). |
| `sign_specialty_contract` terms echo | `markets-specialty.ts:538-548` | Same tool group; returns `...terms` with the contract id. |
| `namedDeadlines` florist loop | `src/farmbench/engine/observe-alerts.ts:655-671` | Called from `src/farmbench/engine/observe-views.ts:5109` inside the observation builder (`observe.ts#buildObservation`). Pushes `specialty:delivery:<contractId>` with `enablingTool: settle_specialty_contract`. |
| `identityPreserved` sales slice | `src/farmbench/engine/observe-views.ts:1666-1676` | Called by `buildSalesObservationSlices` from `buildObservation`. Reads `(lot as {programmeId}).programmeId`, not `lot.specialtyIdentity.programmeId`. |
| `SPECIALTY_CONTRACT_DOC_ROWS` | `src/farmbench/tools/registry/observe.ts:173-191` | Published by `get_market_offers` at `observe.ts:1762`. Hard-coded rows for `malting_barley`, `ip_corn`, `ip_soybean` only. |
| `SignedSpecialtyContract` readers | `src/farmbench/engine/specialty-contracts.ts:17-34` | Only `namedDeadlines` (`observe-alerts.ts:655`), `sign`/`settle` (`markets-specialty.ts:128`), the refuge seed gate (`input-market.ts:1179`) and invariants. No read tool lists a contract. |
| `florist_direct` channel terms | `src/farmbench/catalog/data/markets/markets.json:100-116` | Read by `get_market_channels` through `marketChannelsToolEntries` (`market-channels.ts`). |

## What works

- The florist programme is listed by `get_specialty_terms` (14 programmes, `florist_recurring` last), with `unit: bunch`, `deliverySlots: [morning, afternoon]`, a 15c/unit shortfall rate and its four required documents.
- The delivery deadline is observable: `namedDeadlines` pushes the signed contract's `deliveryDay`/`deliveryYearIndex` into the observation's deadline wall with `enablingTool: settle_specialty_contract`. Overdue deadlines are clamped to at least `-7` days for display (`observe-views.ts:5110-5116`), so an overdue contract stays visible.
- The florist direct channel's own terms (18% premium, morning slot, 2,400 bunches/day) are readable through the market-channel tool.

## What is broken or missing

- **No contract read.** An agent can sign a contract and file documents, but no tool returns the contract's filed documents, booked slot, committed quantity, settled lots or remaining obligation. The only trace is a deadline id. After settlement the deadline disappears (`settledLotIds.length > 0` filter), so a multi-lot contract becomes invisible. See FB-13.
- **The document table has already drifted.** `SPECIALTY_CONTRACT_DOC_ROWS` lists documents for 3 of 14 programmes and has no florist row (`floristDocRowsPublished: 0`), even though the florist terms require four documents. It is a second copy of the programme data. See FB-08.
- **The observation's identity slice reads the wrong field.** Harvest lots carry `programmeId` at the top level, but a programme persisted by `sample_lot` lives at `lot.specialtyIdentity.programmeId`; such lots do not appear in `identityPreserved`. The slice also labels the per-bunch premium `premiumCentsPerBu`. See FB-19, FB-14.
- **No slot availability or shortfall projection read.** The programme publishes two slots but nothing reports which are open, reserved or consumed (`marketSalePaths.directSales` slot keys are write-only from the agent's view).
- **Nothing in the four intent documents defines the florist programme.** `lat.md/marketing-channels.md`, `compliance-trade.md`, `catalog-domains.md` and `events-markets.md` describe the grain/IP analogues; the flower page `lat.md/flowers.md` covers the direct channel and the demand path, not `florist_recurring`. The programme exists only in code (`SPECIALTY_PROGRAMME_TERMS`, `specialty-contracts.ts:996-1028`).

## How to fix

1. Add a read-only `get_specialty_contracts` tool (or extend `get_specialty_terms` with a `contracts` section) that projects each `SignedSpecialtyContract`: id, programme, slot, delivery day, committed quantity, documents filed vs required, settled lots, and a settlement status derived from the clock.
2. Delete `SPECIALTY_CONTRACT_DOC_ROWS` and publish rows derived from `SPECIALTY_PROGRAMME_TERMS` (`documents` + `programmeId`), so the florist row appears automatically.
3. In `observe-views.ts`, read `lot.specialtyIdentity?.programmeId ?? lot.programmeId` and rename the premium field to a unit-aware name.
4. Document the florist programme in `lat.md/flowers.md` (or `marketing-channels.md`) as the intent owner before extending it further.
