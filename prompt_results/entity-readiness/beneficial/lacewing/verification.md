# Verification - lacewing release

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/precision-agronomy.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/invariants.md`, `lat.md/crops.md`, plus implementation-map files as needed. Code read: `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `pests.ts`, `crop-operations.ts`, `observe.ts`, `observe-alerts.ts`, `state/invariants-extra.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/registry/field-work.ts`, `tools/input-schema-fallbacks.ts`, `catalog/provisional.ts`, `catalog/data/products/bee_supply.json`, `catalog/data/crops/corn.json`, `catalog/data/crops/soybean.json`, `core/ids.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days

No evidence in this audit is classified `runtime-probed`.

## Notes on prior claims

- The prompt's implementation notes say no `beneficial:` product row exists for lacewing. Current source contradicts that: `beneficial:lacewing` is a catalog product in `bee_supply.json` (81-94), so the lot-selection path is reachable. This is a **corrected** prior claim, not a finding.
- The prompt's section-3 wording places `cropRelevantBeneficialSuppression` in `agronomy.ts`; the symbol is owned by `src/farmbench/engine/beneficials.ts` (335). Recorded as prompt drift, not a codebase finding.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and verdicts |
| committed-artifact | Dated artifact | Not used to establish current status |
| runtime-probed | Live execution | None |
| historical | Earlier report claim | Only a starting point |

## Environment notes

- The prompt's deliverable path text says `beneficials/lacewing/`; the batch target is `beneficial/lacewing/`. The batch target was used.
- No I/O errors were encountered.

## Commands used

- File reads and `grep`; no test, build or run command.

## Re-verification checklist

1. `LW-01`: confirm the settlement call still passes one profile id.
2. `LW-02`: confirm the lot-consumption path still posts the per-acre charge.
3. `LW-03`: check `lat.md/precision-agronomy.md` line 65.
4. `LW-04`: check `untilDay` arithmetic and clamp.
5. `LW-05`: check for a beneficial expiry alert.
6. `LW-06`: check `activeBeneficialReleaseView` target selection.
