# Stage 6: Crop loss and quality — potato_pvy / potato_blackleg (provisional)

**Verdict: Not functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Pressure survives treatment only via `advancePestPressure` with caller efficacy 0 in seeded pressure | `src/farmbench/engine/pests.ts#advancePestPressure:23-52; agronomy.ts:531-533` | source-verified | PF7 |
| Lot quality/value factor multiplies disease pressure at harvest | `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:2160-2171` | source-verified | PF2 |
| All sale outlets price persisted lot value | `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:1040-1191; market-channels.ts#sell_direct; markets.ts#sell_product` | source-verified | — |

## Complete trace

- **Persisted state:** `field.cropQuality`, lot `grade`/`valueCents` from `harvestToInventory`.
- **Observation:** `readGrainLotQuality`, `get_value_added_status` style readouts expose grade/value.
- **Ledger / NAV:** `computeNav` prices `inventory` from `lot.valueCents` (scoring.ts:540-548).
- **Sale outlets:** sell_direct / sell_product / elevator all read persisted lot value, not a caller label.

## Findings raised in this stage

- PF2
- PF7

## Regression proposals

- **Positive:** A severe outbreak lowers persisted lot grade and every sale outlet pays the lower value.
- **Negative:** A severe PVY/blackleg potato outbreak (no branch) or waterhemp outbreak (species-agnostic seedbank) leaves lot value unchanged (current defects).
