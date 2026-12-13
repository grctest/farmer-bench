# Stage 4 - Rinsate

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `manage_sprayer action=rinsate` (`src/farmbench/tools/registry/sprayer-hygiene.ts:111-141`) |
| Phase | `M/A/E` |
| Schema | generated fallback: `machineId|machine_id`, `legal` (default true), `action` (`input-schema-fallbacks.json`) |
| Handler | `disposeRinsate` (`src/farmbench/engine/sprayer-hygiene.ts:699-773`) |
| Requirements | registered machine (`:707-709`) |
| Idempotency | `rinsateRecordIdFor(clock, machineId)` - one disposal per machine and day; replay returns `ALREADY_CONTAINED` (`:713-720`) |
| Records | bounded at 24 (`MAX_RINSATE_RECORDS`, `:34,721-723`) |
| Cash | fixed `RINSATE_DISPOSAL_COST_CENTS` 1500 + `ILLEGAL_RINSATE_FINE_CENTS` 25000 when detected (`:44-45,727-745`) |
| Detection | seeded `bernoulli(RINSATE_DETECTION_PROBABILITY = 0.25)` only when illegal (`:46,726-736`) |
| Residue effect | legal disposal clears that machine's residue through the shared helper; illegal leaves it (`:748-760`) |
| Posting | `pay` posts `crop_protection`/cash once (`:155-175,766-771`) |

## Recovery paths

- Insufficient funds returns `INSUFFICIENT_FUNDS` with no state change
  (`:737-740`); the agent can borrow or sell and retry.
- Record cap returns `RECORD_CAP_EXCEEDED` (`:721-723`); no partial write.
- Replay returns `ALREADY_CONTAINED` (`:713-720`) and charges nothing.

## Defaults and aliases

`legal = input['legal'] !== false` - the default is legal disposal
(`registry/sprayer-hygiene.ts:113`). The exported schema carries `legal` and the
machine id aliases. The handler does not read a `method` key, and the schema
does not offer one, so "all aliases match the exported schema" holds for the
fields it reads.

## Stage verdict

**Fully functional (source-verified).** Bounded, idempotent, priced, with a
seeded illegal-disposal risk and clear recovery codes.
