# Gate 4 — Propagating

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Spread path | Mechanism | Evidence |
|---|---|---|
| NAV structure | `PERENNIAL-<fieldId>` structure resale tracked in NAV | `blockStructureId`, `removeBlock:1213` |
| Owner-hour cap | Shared `PERENNIAL_OWNER_HOURS` with scheduler daily cap | `tools/registry/perennial-blocks.ts` |
| Other blocks | Shared labour/cash | `applyBlockWork:536` |
| Fruit lots | One lot per bearing year | `:947` |
| Liens | `lienSaleGuard` before sale | `:1058` |
| Successor field | Removal writes `orchard_replant` disease history | `:1225`; host group `crop-quality.ts:1635` |

**Prompt drift (Low):** the prompt claims no disease spread path exists; current
source records block disease pressure and host-group pressure. **Verdict: pass (source-verified; drift noted).**
