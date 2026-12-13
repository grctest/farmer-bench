# Verification - weed-tool ladder and resistance

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md`, `lat.md/invariants.md`, `lat.md/tool-domains.md`, plus implementation-map files as needed. Code read: `src/farmbench/engine/application-constraints.ts`, `agronomy.ts`, `pests.ts`, `crop-operations.ts`, `spatial-nutrients-spray-health.ts`, `observe-alerts.ts`, `state/invariants*.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-resistance.ts`, `tools/registry-work-orders.ts`, `tools/registry/scheduler.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days

No evidence in this audit is classified `runtime-probed`.

## Notes on prior claims

- The implementation note says WD-02 is corrected because `projectResistanceTrajectory` reaches settlement via `fieldMoaResistance`. Source contradicts it: `fieldMoaResistance` does not import the projection, and a repo-wide grep finds no caller. The earlier `lat.md` statement that the projection is hypothetical is correct; the note is stale. Recorded as WR-01.
- `resistanceFactorAfterSpray` does have production callers (`agronomy.ts` 666/717, `spatial-nutrients-spray-health.ts` 861), so the dynamic itself is live.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and verdicts |
| committed-artifact | Dated artifact | Not used |
| runtime-probed | Live execution | None |
| historical | Earlier report claim | Starting point only |

## Environment notes

- The target folder is the batch target `weeds/weed-resistance/`.
- No I/O errors were encountered.

## Commands used

- File reads and `grep`; no test, build or run command.

## Re-verification checklist

1. `WR-01`: `grep -rn projectResistanceTrajectory src/farmbench` - confirm no caller or confirm the new advisory wiring.
2. `WR-02`: check for a `weedResistance` invariant.
3. `WR-03`: compare the efficacy cap at `agronomy.ts` 1669-1671 with `SPRAY_RESISTANCE_GATE`.
