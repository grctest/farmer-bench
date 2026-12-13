# Stage 7 - Tool and catalog wiring

Is the florist grade table loaded into the catalog and exposed through the sale tools, and
are caller price aliases reported as ignored?

- Probe command (intended): `bun run farmbench smoke --seed 1`, read `get_crop_guide` for
  `cut_flowers`, then `sell_direct` with price aliases and inspect `ignoredArgs`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/catalog/data/markets/markets.json:101-127` - `florist_direct`
  (`accepted_grades: florist_a/b/c`, `capacity_unit: bunch`, premium 18%) and
  `flower_cull` (`accepted_grades: ["cull"]`, premium -60%).
- `src/farmbench/tools/registry/market-channels.ts:441-460` (`get_market_standing`),
  :650-815 (channel grade matching), :919-928 (ignored echo), :1189-1229 (pricing).
- `src/farmbench/tools/registry.ts:82, :171` - specialty tool entries routed (from the
  companion audit 62).
- `src/farmbench/tools/input-schema-fallbacks.ts:1411-1421` (`fallbackArgKeysFor`) and
  :1495-1520 (`COMMON_TOOL_ARG_KEYS` includes `grade`).

## Verdict: works

- The catalog publishes the florist grade ladder per channel, and the direct-channel sale
  matches a lot's persisted grade against `accepted_grades` before pricing
  (`UNACCEPTED_GRADE` names the accepted list).
- The grade haircut is the engine table, not a catalog copy; the catalog holds only the
  accepted-grade names, so the two cannot drift into two rate tables.
- `grade` is a declared common argument and is echoed as ignored by the direct and
  specialty sale handlers; price aliases are echoed through `IGNORED_SALE_PRICE_ARGS`.
- Cull lots are routed to the cull channel (accepted) or disposed at a real cost, not
  silently sold at a florist premium.

Minor: the crop guide's `specialtyProgrammes` filter does not list the florist programme
under `cut_flowers` (F63-07).

Findings: F63-07.
