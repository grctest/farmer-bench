# Stage 5 — Tool exposure

Design intent: the agent must invoke storage and drying tools through the public dispatcher before a sale.

Current source: `store_grain` is exposed at `tools/registry/storage.ts:1538`; `estimateStorage` (`:1279-1304`) accepts `estimate`, `prep_bin`, `enter_bin`, `dry`, `dry_batch`, `aerate`, `move` (`:1285-1293`). Drying calls `grainGradeAfterDrying` (`storage.ts:717,915`) via `crop-quality.ts:1837`. There is no standalone `dry_lot` tool — F17-04 (Low). Unsafe storage can be refused with `UNSAFE_STORAGE` (`storage.ts:690-703`).

Verdict: **works via `store_grain`.** Fix F17-04: expose `dryerAvailable` in observation or add a dedicated `dry_lot` entry for agent discoverability. [source-verified]
