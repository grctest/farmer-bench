# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with
source inspection and a fixed-seed dispatcher probe (seed `1`, no model
provider).

## Evidence classes

- `runtime-probed` — dispatcher `invokeTool` on an in-memory seed-1 run:
  probes A1–A4 (honey residue), B2 (caller grade/price), C1 (IP gates), D1
  (saved trait seed fine), E1 (pre-quote refusal).
- `source-verified` — file/line and symbol anchors below.
- `not-verified` — no full 365-day season or leaderboard score was replayed;
  score effects are inferred from the posted cash/fine ledger entries and the
  `scoreFarmRun`/NAV pipeline (see `lat.md/scoring.md#NAV and outcomes`).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` | yes | yes (line 455) | no (module-local registry const) | 2 |
| `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` | yes | yes (line 1084) | yes | 3 |
| `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | yes | yes (line 1060) | yes | 16 |
| `src/farmbench/engine/food-safety.ts#honeyResidueViolationActive` | yes | yes (line 1047) | yes | 8 |
| `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | yes (line 370) | yes | 6 |
| `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` | yes | yes (line 233) | yes | 6 |
| `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents` | yes | yes (line 345) | yes | 7 |
| `src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents` | yes | yes (line 201) | yes | 6 |
| `src/farmbench/engine/specialty-contracts.ts#cleanoutHoursRequired` | yes | yes (line 255) | yes | 24 |
| `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit` | yes | yes (line 410) | yes | 19 |
| `src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT` | yes | yes (line 422) | yes | 8 |
| `src/farmbench/engine/specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` | yes | yes (line 392) | yes | 5 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes (line 645) | yes | 32 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes (line 1408) | yes | 27 |

## Source files cited

- `src/farmbench/engine/food-safety.ts` — present
- `src/farmbench/engine/specialty-contracts.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/input-market.ts` — present
- `src/farmbench/tools/registry/food-safety-residue-lab.ts` — present
- `src/farmbench/tools/registry/markets-specialty.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/registry/inputs.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/compliance-trade.md#Food safety` | yes |
| `lat.md/compliance-trade.md#Specialty contracts and identity preservation` | yes |
| `lat.md/marketing-channels.md#Specialty contracts` | yes |
| `lat.md/flowers.md#Markets and settlement` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Runtime probe record (seed 1)

Probe executed with `bun` against the current tree. It created an in-memory
run (`createRun({ seed: '1' })`), established an apiary, injected fixture
inventory lots, and called the public dispatcher tools. Nothing was persisted.

| Probe | Call | Result |
|---|---|---|
| A1 | `clear_honey_residue {colonyId:'B-001', verified:true}` | `VALIDATION_ERROR`, `ignoredArgs:['verified']`; flag stayed true |
| A2 | `sell_product {product:'honey_extracted', quantity:1}` | `HONEY_RESIDUE_VIOLATION`; lot held at 3 |
| A3 | Add unrelated clean honey lot pass, retry clear | `OK`, flag cleared (finding F-01) |
| A4 | Release withdrawal tick, `sell_product` | `TRACEABILITY_INCOMPLETE` (fixture lot had no lineage) |
| B2 | `settle_specialty_contract` with caller grade/price | `OK`; `ignoredArgs:['priceCentsPerUnit','grade']`; grade `sample`, price `391` |
| C1 | Signed `ip_corn`, filed docs, bare lot | `IDENTITY_GATES_FAILED`; failed `approvedSku,isolation,cleanout,offType`; `settlementCents:0`; `refuge:true` |
| D1 | Saved trait seed (`traitLicensed:false`) | `PLANTING_BLOCKED`, `fineCents:50000`, cash `-50000`, one fine posting |
| E1 | Honey sale with residue flag + caller price | `HONEY_RESIDUE_VIOLATION`; cash `0`; quantity unchanged |

## Summary

- Anchors checked: 14
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 1 (module-local registry const, expected)
- lat.md references unresolved: 0
- Runtime probes: 8 (A1–A4, B2, C1, D1, E1)
- Findings: 2 High, 1 Medium, 3 Low (see `findings-and-fixes.md`)

## Implementation verification (2026-12-31)

Commands run against the fixed tree, with results:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts -t "apiary residue block and clearance"` | 5 pass, 0 fail (same-colony pass clears; unrelated lot pass refused) |
| `bun test tests/unit/engine/ip-identity-state-gates.test.ts` | 8 pass, 0 fail (new refuge fail-closed regression + updated gate expectations) |
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/specialty-settle-input.test.ts` | 10 pass, 0 fail |
| `bun test tests/strict-policy-gates.test.ts -t "opt-in refuge gate"` | 1 pass, 0 fail |
| `bun test tests/unit/w4-inputs.test.ts -t "refuge"` | 4 pass, 0 fail |
| `bun test tests/unit/tools/p0-specialty-gates-integrity.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-canola.test.ts -t "CAN-02"` | 2 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-sunflower.test.ts -t "persisted gate evidence"` | 1 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-soybean.test.ts -t "commodity beans and caller labels"` | 1 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-corn-early.test.ts -t "CE-02"` | 2 pass, 0 fail |
| `bun /tmp/probe-grade-residue.ts` | A3 cross-lot pass refused (`VALIDATION_ERROR`), F-02 refuge gate false, F-03 attested order `REFUGE_REQUIRED` with `ignoredArgs` |
| `bunx biome check <touched files>` | 0 errors (pre-existing warnings only) |

Notes:

- Full-repo `bun run types` was not run per scoped-verification limits; a
  scoped `tsc --noEmit` project for the touched files timed out at 180 s and is
  recorded as environment-limited. All touched modules were exercised by the
  tests above.
- `tests/unit/entity-readiness/crops-canola.test.ts` and
  `crops-sunflower.test.ts` have two pre-existing failures unrelated to these
  findings (CAN-12 planting windows; SF-01 storage spoilage) that were present
  before the refuge/gate edits.
- No golden, reference or API-manifest artifact was regenerated; the changed
  behaviour is in engine gates and does not alter generated artifact content,
  though any golden that assumes a refuge-free `ip_corn` settlement would need
  a fixture update if replayed.

