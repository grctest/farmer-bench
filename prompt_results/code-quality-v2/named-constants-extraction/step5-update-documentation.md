# Step 5 — Update documentation

Where an extracted constant becomes an architectural anchor, the graph should carry a narrow link; otherwise no doc change is needed.

## Proposed link updates (text only; not applied)

| New / reused constant | Proposed doc change | Target existence |
|---|---|---|
| `MAX_SEED_CHARS` in `cli/args.ts` | Add to `lat.md/cli-and-operations.md#Command surface` as `[[src/farmbench/cli/args.ts#MAX_SEED_CHARS]]` — it is shared by `run` and `smoke` | Symbol is **proposed**, not present in current source; add only after implementation, then `lat check` to validate |
| `DAYS_PER_CROP_YEAR` reuse in `catalog/crops.ts` / `engine/agronomy.ts` | No new section: `lat.md/core-primitives.md#Calendar` and `lat.md/glossary.md#Simulation terms` already own the constant | `core/calendar.ts:12` exists |
| `OPENING_LEASE_ACRES` / `MAX_OWNER_OPERATOR_HOURS_PER_DAY` | Module-local catalog rules — no `lat.md/` section warranted (`lat.md/catalog-domains.md` already covers catalog provenance) | Symbols proposed, not present |
| `SPRAY_DRIFT_REENTRY_DAYS` | Keep in `engine/agronomy.ts`; if a later audit makes it an anchor, add `[[src/farmbench/engine/agronomy.ts#SPRAY_DRIFT_REENTRY_DAYS]]` to `lat.md/crop-operations.md` | Symbol proposed, not present |

## Backlinks

For each extraction, add a `// @lat:` comment only if the constant becomes a documented anchor. The Purpose/Owner/Sync comment proposed in [step3-extract-in-place.md](step3-extract-in-place.md) is sufficient for module-local rules. Do not duplicate an existing backlink on a neighbouring declaration.

## Guardrail

No `lat.md/` file was edited in this audit. Because the proposed symbols do not yet exist in source, adding wiki links now would break `lat check`; links are deferred to the implementation pass in the same change as the constants.
