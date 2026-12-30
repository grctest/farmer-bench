# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, with a fixed-seed `--seed 1` dispatcher probe.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live callers in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome` | yes | yes | yes | `advanced-systems.ts:1530` (`roll_forward_contract`) |
| `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome` | yes | yes | yes | `advanced-systems.ts:1864` (`cancel_forward_contract`) |
| `src/farmbench/engine/marketing-contracts.ts#forceMajeureClaimStatus` | yes | yes | yes | `advanced-systems.ts:2032`, `quotes.ts:794`, `compliance.ts:847`, `marketing-contracts.ts:299` |
| `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` | yes | yes | yes | via `hta*FeeCentsPerBu()` / `basisLockFeeCentsPerBu()` / `minimumPrice*CentsPerBu()` consumed by `marketing-contracts.ts` and `contractFeeBandMenu` |
| `src/farmbench/tools/registry/advanced-systems.ts#roll_forward_contract` | yes | yes | (registered tool, not a module export) | registry entry at `advanced-systems.ts:1472` |
| `src/farmbench/tools/registry/advanced-systems.ts#cancel_forward_contract` | yes | yes | (registered tool) | registry entry at `advanced-systems.ts:1825` |
| `src/farmbench/tools/registry/advanced-systems.ts#claim_force_majeure` | yes | yes | (registered tool) | registry entry at `advanced-systems.ts:1996` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | called by the observation read path and tests |

Supporting anchors checked:

- `src/farmbench/engine/marketing-contracts.ts#forceMajeureReconciliationCents` — declared `:110`, called by `settleDueForwardContracts` `:1191`.
- `src/farmbench/engine/marketing-contracts.ts#fileForceMajeureRecord` — declared `:268`, called by `file_force_majeure` (`compliance.ts:917`).
- `src/farmbench/tools/registry/compliance.ts#file_force_majeure` — declared `:880`, exposes the filing path.
- `src/farmbench/tools/registry/quotes.ts#get_contract_terms` — `:763`, reads contract state + fee bands + claim status.
- `src/farmbench/engine/calibrated-finance.ts` — `CONTRACT_FEE_BANDS` at `:41`.

## Source files cited

- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry/compliance.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/events-markets.md` | yes |
| `README.md` | yes |

## Tests run

- `bun test tests/unit/w4-marketing.test.ts` — 10 pass / 0 fail (includes the force-majeure granted-relief and cancel accounting regressions).

## Runtime probe

- `bun prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer/run/probe-roll-cancel.ts`
- Output: `run/probe-roll-cancel.output.txt`
- Fixed seed `1`, day 365 evening (tick 1458), 0 thrown errors.
- Probe fixture: one field set `trafficable: false` before `file_force_majeure` (field trafficability is otherwise written only by the agronomy system).

## Summary

- Anchors checked: 8 prompt anchors + 5 supporting anchors
- Missing anchors: 0
- Zero-caller anchors: 0
- lat.md references unresolved: 0
- Runtime probes: executed (`runtime-probed`)
