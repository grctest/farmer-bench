# Stage 1 — Orientation

The agent must be able to discover ecosystem programs, evidence status, credit units, payment terms and the enabling tools from its normal observation loop before it can plan a credit sale. **A structured sales slice now exists, but it publishes a zero quote and zero evidence count, so the observation understates rather than exposes the business.**

## What works

- `buildObservation` publishes a `sales` slice when any sales view is present (`src/farmbench/engine/observe.ts:1249`), assembled by `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1971,2076`).
- An `ecosystem` view is built whenever records exist (`observe-views.ts:733-751`) with `records` (id, programId, status, creditsIssued), `verifiedCredits`, and `enablingTool: 'settle_ecosystem_credits'`; the matching `Observation.sales.ecosystem` type is declared at `observe.ts:744-756`.
- Contract-end deadlines surface as alerts with `enablingTool: 'settle_ecosystem_credits'` (`src/farmbench/engine/observe-alerts.ts:622-638`).
- A `sell_ecosystem_credits` profit opportunity exists (`src/farmbench/engine/profit-opportunities.ts:327-331`) with relevance 20 even before verification (`:657-662`), so the settle action is discoverable. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## What is broken or missing for an AI agent

- **F-04 — the view hardcodes the two most decision-relevant numbers.** `settlementQuoteCents: 0` and `evidenceLogged: 0` are literal constants in the projection (`observe-views.ts:740-741`) even when the record carries a real engine quote (`ecosystem-markets.ts:273-276,320-323`) and filed evidence (`operations-log.ts:193-208`). An agent reading the observation sees a zero-value credit and no evidence progress.
- **F-04 — budget pruning can drop the slice entirely.** The whole sales projection is capped at 900 characters (`observe-views.ts:213`) and pruned in a fixed order where `ecosystem` is eighth (`observe-views.ts:216-230,238-247`); a field-heavy farm can lose the credit view while still seeing other slices.
- **F-01 — the enabling enrollment tool is not reachable through the advertised schema.** `enroll_ecosystem_market_season` (`programs.ts:683`) has no narrow schema entry (`src/farmbench/tools/input-schema-fallbacks.json`) and the committed `docs/reference/tools/programs-2.json` closes the schema with `additionalProperties:false` while omitting both `programId` and `practice`. The `sell_ecosystem_credits` opportunity never points at enrollment. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- No program catalogue, per-acre rate, registry fee or payment-term view is published; `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`ecosystem-markets.ts:22-29`) and `ecosystemRegistryFeeCents` (`:99-104`) stay internal.

## How to fix

1. Populate `settlementQuoteCents` from `record.settlementQuoteCents` and `evidenceLogged` from the filed operations-log count for the record's field/practice; never emit a hard-coded zero for a populated record.
2. Raise `SALES_SLICE_CHAR_BUDGET` or move `ecosystem` earlier in `SALES_SLICE_PRUNE_ORDER` so credit value survives a full-state observation.
3. Add a narrow fallback-schema entry (and `REQUIRED_TOOL_ARGS` alternatives) for `enroll_ecosystem_market_season` exposing `programId`, `practice`, `fieldId`, `cropId`, `acres` and `loggedActions`, and add an enrollment opportunity with an `enablingTool` hint.

## Evidence

Source-verified: `observe.ts:744-756,1249`; `observe-views.ts:213,216-247,733-751,1971,2076`; `observe-alerts.ts:622-638`; `profit-opportunities.ts:327-331,657-662`; `ecosystem-markets.ts:22-29,99-104,273-276`; `programs.ts:683-699`; `input-schema-fallbacks.ts:471-477`; `docs/reference/tools/programs-2.json` (`additionalProperties:false`, no `programId`/`practice`). [[lat.md/tool-domains#Tool domains#Schema fallbacks]] No fixed-seed probe result is available (F-09).
