# Stage 8 - Evidence and settlement

Prompt stage 8: does a fixed-seed 365-day year produce observable evidence that
output is minted once, consumed once and settled, or is the mechanic cosmetic?

## Is the mechanic cosmetic?

**No.** Every named stage has a live tool caller and a real state mutation with
ledger settlement (stages 2-5). The once-guards are structural, not prose:

- per-line/day capacity counters and a batch high-water sequence
  (`value-added-processing.ts:777-798`, `968-1005`);
- ledger once keys for biogas, energy conversion, energy settlement and power
  export (`diversified-enterprises.ts:717-748`, `855-950`, `1214-1255`;
  `power-system.ts:619-690`);
- per-field/day digestate stamps (`diversified-enterprises.ts:1528-1545`);
- the graded-lot re-run guard and unique graded ids (`postharvest.ts:456-470`,
  `565-575`);
- full-removal consumption (`storage-logistics.ts:885-925`).

## Probe design (not run in this batch)

Runtime probes are forbidden by the batch rules. The fixed-seed probe to run
later:

Setup: `--seed 1`, standard realism ruleset, 365 days.

1. `build_processing_line` (for example cheese), `build_postharvest_line`
   (wash_pack), `build_digester`, `convert_field_to_energy` on an empty field.
2. Harvest a crop, then `process_harvest_lot` the harvest lot; note the source
   lot id and the graded lot id.
3. `process_value_added_batch` on a milk (or graded produce) lot; note the
   source and output ids.
4. `settle_biogas_revenue`, then `apply_digestate` on a field;
   `settle_energy_contracts`; `sell_power_export`.
5. Try to sell the source lot again and to re-process the output; try to
   re-settle biogas and energy in the same year.
6. Reconcile: sum of inventory lot values vs the inventory ledger account;
   cash delta vs posted costs/proceeds; batch count vs `batchSequence`.

Assertions:

| Assertion | Expected today | Basis |
|---|---|---|
| Source lot gone after full processing | yes | `storage-logistics.ts:906-908` |
| Output product differs (`processed_*`) | yes | `value-added-processing.ts:942-960` |
| Re-process output | refused `UNKNOWN_PRODUCT` | `248-256`, `748-757` |
| Re-grade a graded lot | refused `ALREADY_GRADED` | `postharvest.ts:456-470` |
| Second biogas settlement same year | refused `ALREADY_SETTLED` | `1227-1233` |
| Second energy settlement same site-year | refused / one posting | `855-950` |
| Zero-quantity inventory rows | none on these paths | stage 7 |
| Inventory lot value vs ledger inventory | diverges by trim loss | OF-02 |
| Expired graded lot at elevator | sold (gate missing) | OF-05 |

## Settlement

The processed, digestate and energy outputs settle through the ledger exactly
once per event; the source is consumed once. The known settlement gaps are
value-only: the post-harvest trim loss is not posted (OF-02), and the graded
lot's expiry gate is not enforced on every outlet (OF-05). A 365-day NAV
comparison was not run.

## Verdict

Mint-once/consume-once is live and well guarded. "Settled" needs the two fixes
above before the flow can be called fully auditable end-to-end.
