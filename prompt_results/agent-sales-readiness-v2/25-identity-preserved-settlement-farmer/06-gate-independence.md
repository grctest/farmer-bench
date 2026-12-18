# Stage 6 - Gate independence

Question: fail each gate in turn; every failure must block the premium, not just warn.

**Verdict: FAIL.** Gates that are actually evaluated do block, but two gates cannot be failed in a
normal season and two programmes pass with no evidence at all.

## Design intent (lat.md)

- `lat.md/marketing-channels.md`: "Acceptance is an AND gate: cleanout evidence, isolation distance
  and sampled off-type share are independent, so a premium quote alone never pays a
  nonconforming lot."
- `lat.md/compliance-trade.md`: each helper "must block settlement when false" (the prompt's own
  wording mirrors this).

## What the code does (source-verified)

`markets-specialty.ts#settle_specialty_contract` computes `gates` with
`specialtyIdentityGates(programmeId, identity)` and returns `IDENTITY_GATES_FAILED` when
`usesPersistedGates && !gates.allMet` (lines 1159-1227). A warning-only branch does not exist.

Per-gate walk (with the pure probe on an empty identity record):

| Gate | Can it fail in a normal season? | Independent block? |
|---|---|---|
| `approvedSku` | yes (wrong/missing seed) | yes |
| `isolation` | yes (never recorded) | yes, but cleared by a caller number |
| `cleanout` | yes (0/0 -> `no_evidence`) | yes, but can dead-end |
| `offType` | yes (saved seed purity 0.95 -> 5%) | yes |
| `refuge` | **no** - waived unless the agent volunteers refuge fields; no programme document requires it | no |
| `audit` | **only** if the seed lot is flagged `traitLicensed: false` or already failed | effectively always true |

Pure probe:

```
ethanol_processor  allMet true   (empty record)
fresh_pumpkin      allMet true   (empty record)
ip_corn            allMet false  (every documented gate fails)
florist_recurring  allMet false  (variety_record has no writer)
```

## Additional independence defects

1. **Settlement re-derives rather than reading the persisted sample.** `sample_lot` writes
   `offTypePct`, `cleanoutHoursLogged/Required`, `refugeAcres`, `stewardshipAuditPassed` and
   `sampleId` onto the lot/field, but `deriveIdentityRecord` recomputes all of them at settlement
   from the seed chain, hygiene records and work orders. The sample's gate readout can therefore
   disagree with the settlement verdict, and re-sampling cannot change most gates.
2. **No per-gate recovery hint.** A failed settlement returns one `enablingTool: 'sample_lot'`
   for every failed gate (line 1222). Isolation is fixed by `record_isolation`, cleanout by
   `manage_sprayer clean` plus bin prep, SKU/purity by `order_input`; only the last is sample-shaped.
3. **Florist `variety_record` is unsatisfiable.** `floristVarietyRecordMet` needs
   `record.variety`, but neither whole-field nor zoned flower harvest passes a variety
   (`crop-completion.ts` flower `harvestToInventory` call and `crop-zones.ts#harvestZone`), and no
   tool writes `specialtyIdentity.variety`. `sample_lot` derives it from the seed chain, which is
   empty for `FL-` / zone lots.
4. **`allMet` truthiness.** See Stage 3, item 6.

## Fixes

1. Make refuge a real gate for trait programmes (add the document; fail on absence).
2. Replace the inferred audit with a real audit outcome.
3. Source gate evidence from one persisted record written at plant/harvest, and have both
   `sample_lot` and `settle_specialty_contract` read that record instead of re-deriving.
4. Return `failed: [{gate, enablingTool}]` per gate.
5. Stamp the flower variety at cut/plant time from the catalog variety id so the florist gate is
   satisfiable, or drop `variety_record` from the florist terms.
