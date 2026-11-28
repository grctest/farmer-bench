# Wet-bale forage farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers from the current tree.

**Docs read (non-test):** `lat.md/crops.md#Forage enterprise`, `lat.md/crop-operations.md#Hauling and storage`, `lat.md/environmental-systems.md#Manure storage and valorization`, `lat.md/weather.md#Daily weather`, `lat.md/scoring.md#NAV and outcomes`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Forage-storage path | Result | Evidence |
| --- | --- | --- |
| Storage-kind loss | HELD — field 4%/month ×1.6 wet, capped by capacity | `forage.ts:101-106,461-475` `S`,`R` |
| Combustion risk | HELD — wet baling refused; nightly draw posts a balanced loss | `forage.ts:665-667,481-543` `S` |
| Quality decay | HELD — moisture/storage downgrade persisted on Night | `forage.ts:544-558` `S` |
| No free barn saving | PARTIAL — spoilage hits NAV, but not P&L; replacement feed indirect | `forage.ts:473-475`; `scoring.ts:540-543` `S` — F-1/F-3 |
| Inventory truth | HELD — integer-floored and capped by both lots | `forage.ts:465-475,497-503` `S` |

**Bottom line:** free outdoor storage is defeated; three open findings (2 Medium, 1 Low). Ranked detail in `findings-and-fixes.md`.
