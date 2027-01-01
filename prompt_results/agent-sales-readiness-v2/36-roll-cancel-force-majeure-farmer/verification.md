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

## Post-implementation verification (2026-12-31)

Re-checked against the current `src/` tree after implementing F-01..F-09.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/v6-coop-hedging-farmer.test.ts` | 8 pass / 0 fail (includes H-01 natural roll call) |
| `bun test tests/unit/w4-marketing.test.ts` | 10 pass / 0 fail (force-majeure + cancel accounting) |
| `bun test tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` | 9 pass / 0 fail (CH-14 evidence gate) |
| `bun test tests/unit/sales-tails-contracts.test.ts tests/unit/sales-readiness-v2-forward-hta-impl.test.ts` | 7 pass / 0 fail (fee bands, relief reconciliation, contract terms) |
| `bun test tests/unit/agent-sales-readiness-v2-roll-cancel-fm.test.ts` | 7 pass / 0 fail (new regressions, see below) |
| `bun test tests/unit/engine/p0-contracts-integrity.test.ts -t "force majeure evidence gate"` | 3 pass / 0 fail |
| `bun test tests/unit/engine/p0-contracts-integrity.test.ts` | 11 pass / 1 fail — unrelated pre-existing shortfall-notice expectation (paid from cash vs posted to payable) |
| `bun test tests/unit/engine/enh-slice-25b.test.ts` | 7 pass / 1 fail — unrelated pre-existing grid-outage extend failure |
| `bunx biome check <touched files>` | no errors; only pre-existing warnings (noShadow, useTemplate) |
| `bun prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer/run/probe-roll-cancel.ts > run/probe-roll-cancel-fixed.output.txt` | exit 0; natural roll now `OK`, `positionId` workaround rejected, single-field force-majeure filing rejected by new multi-day window |

### New regression coverage (`tests/unit/agent-sales-readiness-v2-roll-cancel-fm.test.ts`)

- `roll_forward_contract` natural call with an in-band `feeCentsPerUnit: 3` returns `OK`, `feeCents: 400` (published 4 c/bu), `ignoredFeeOverride: true`, and cash falls by 400.
- Past delivery day returns `rolledToNextYear: true`.
- `cancel_forward_contract` with an in-band `cancelFeeCents` charges the 1,250c published fee and never pays cash.
- Force-majeure filing rejects 1 non-trafficable field (4 ticks) against the 8-tick/2-day window; 2 fields file `OK`; a contract outside the window and an expired filing are `CLAIM_DENIED`; an in-window claim returns `OK` with `reconciliationCents: 1250`.
- `get_force_majeure` and `get_contract_terms` advertise `filingTool: 'file_force_majeure'`, evidence status, and `enablingTools`.
- Relief reconciliation with insufficient cash keeps cash >= 0 and posts the shortfall to `accounts_payable`.
- `get_observation` publishes the signed contract row under `sales.contracts.contracts`.

### Updated test fixture

- `tests/unit/engine/p0-contracts-integrity.test.ts`: the old single non-trafficable-field fixture now asserts the multi-day filing gate (1 field rejected, 2 fields accepted) and matches the new force-majeure record shape.
