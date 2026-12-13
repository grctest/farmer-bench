# Verification - weed seedbank

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/crops.md` (soil / weed seedbank and herbicide carryover), `lat.md/compliance-trade.md` (weed-tool economics), `lat.md/precision-agronomy.md` (pest pressure and resistance), `lat.md/invariants.md`, `lat.md/tool-domains.md`, plus implementation-map files as needed. Code read: `src/farmbench/engine/soil.ts`, `agronomy.ts`, `application-constraints.ts`, `crop-operations.ts`, `crop-completion.ts`, `spatial-nutrients-spray-health.ts`, `yield.ts`, `observe-alerts.ts`, `observe-views.ts`, `state/invariants.ts`, `tools/registry/field-work.ts`, `tools/registry/observability.ts`, `tools/registry-work-orders.ts`, `tools/registry/scheduler.ts`, `validity/authority-map.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days

No evidence in this audit is classified `runtime-probed`.

## Notes on prior claims

- WD-03: the earlier "dead helper" claim about `projectWeedSeedbank` does not reproduce. It is called by `get_field_status` (`observability.ts` 486) and by the field alert (`observe-alerts.ts` 2288), and is marked advisory (`settlementInput: false`). Re-derived, not taken on trust.
- The prompt's stage-2 description of the control term as live is only partly true: the caller passes `controlled: false` (WS-01).

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and verdicts |
| committed-artifact | Dated artifact | Not used |
| runtime-probed | Live execution | None |
| historical | Earlier report claim | Starting point only |

## Environment notes

- The target folder is the batch target `weeds/weed-seedbank/` (the prompt names the same path).
- No I/O errors were encountered.

## Commands used

- File reads and `grep`; no test, build or run command.

## Re-verification checklist

1. `WS-01`: confirm `agronomy.ts` still passes `controlled: false` and the projection passes `true`.
2. `WS-02`: compare `get_field_status`, the observation tail and `scout_field` disclosure.
3. `WS-03`: recompute saturation days from `advanceWeedSeedbank` and the alert threshold.
