# Value-added processing + direct-marketing farmer - agentic readiness audit (v6)

Prompt: `prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm", horizon 365 days. **Runtime not re-probed** (no dispatcher probe authorized).
Claims are **source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** The postharvest/processing stack is
  real: capital lines post to `equipment` and NAV-bearing `structures`
  (`src/farmbench/engine/value-added-processing.ts#buildProcessingLine`,
  `src/farmbench/engine/postharvest.ts#buildPostharvestLine`), batches consume real
  source lots with capacity and cost gates, finished `processed_*` lots carry
  provenance and engine-controlled prices
  (`value-added-processing.ts#processValueAddedBatch`,
  `#finishedGoodPriceCentsPerKg`), the Night pass applies one shelf-life haircut
  (`#advanceProcessingNight`), and every finished-good outlet enforces
  `finishedGoodSaleGate`. One High defect: `sell_structure` recovers a processing or
  postharvest line's capital while the line keeps processing (VA-04).
- **Economic viability: not established.** No fixed-seed 365-day value-added run
  exists or was executed; line capital, labour/energy, spoilage and channel friction
  are not reconciled to a margin view.

## Index

| Document | Contents |
|---|---|
| `01-orientation.md` | Stage 1 - discovery and status surfaces |
| `02-raw-supply.md` | Stage 2 - raw lot supply, identity, withdrawal |
| `03-capital.md` | Stage 3 - postharvest and processing lines |
| `04-processing.md` | Stage 4 - batch and lot processing |
| `05-shelf-life.md` | Stage 5 - shelf life, spoilage, Night haircut |
| `06-marketing.md` | Stage 6 - finished-good outlets and contracts |
| `07-profit.md` | Stage 7 - reconciliation, repeat cycle, payback |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 1 - Medium 0 - Low 0

## Prior finding IDs re-checked

- F10-01: **resolved in current source** (the prompt note is stale).
  `finishedGoodSaleGate` now returns `EXPIRED_PRODUCT` for a spoiled or
  shelf-life-expired batch (`value-added-processing.ts:533-546`), and the specialty
  outlet calls it before settlement (`registry/markets-specialty.ts:970`), as do
  `sell_direct` (`market-channels.ts:874`), `sell_product` (`markets.ts:228`), the
  market system (`market-system.ts:1613`) and community transfer
  (`community.ts:451`). The published type is `FinishedGoodSaleBlockWithSpoilage`.
- Resolved per source: `record_isolation` has a live writer in
  `markets-specialty.ts`; `advanceProcessingNight` posts a cash-neutral
  `losses`/`inventory` write-down. Note: no `DUPLICATE_BATCH` code exists in current
  source - duplicate output ids are prevented by the monotonic `VAL-BATCH` sequence
  (`nextSequenceAfter`) and the active-batch cap (`RECORD_CAP_EXCEEDED`).
