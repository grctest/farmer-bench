# Findings and fixes — greenhouse / specialty-crop farmer (v6)

Source-only audit; findings re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are pending unless visible in the current tree.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| GH-01 | Critical | 5 | `processHarvestLot` treats `lot.quantity` (native `lb`/`cwt`/`t`/`bu`) as kilograms for capacity, labour, energy, trim and value, then mints a graded lot with `quantity = keptKg` but `unit = lot.unit`, mispricing and mislabeling saleable inventory. | `src/farmbench/engine/postharvest.ts:206,208-220,229-234` | Convert the source lot quantity to kg using its unit before processing, and emit the graded lot in kg with a documented unit (or convert back with the inverse factor). | Process a 100 lb lot: kg used internally, graded lot labelled consistently. | Pass a `bu` lot: no kg-as-bushels value inflation. | A14 |
| GH-02 | Critical | 5 | `processedKg` accumulates a `YYYY:day` key per processing day and is never pruned; the invariant rejects `dayKeys.length > 3`, so a fourth distinct processing day invalidates persisted state on the next read. | `src/farmbench/engine/postharvest.ts:197-198,279-284`; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` (116–118) | Bound `processedKg` to the current and last two days (rolling window), or raise the invariant with an explicit retention contract. | Process on five distinct days: state stays valid each tick. | Process on four days: invariant holds. | A14 |
| GH-03 | High | 6 | No protected-pure profitable reference exists; committed whole-farm artifacts report a seed-1 loss and GH-01/02 corrupt or abort any margin. | `README.md`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a sanctioned protected-cultivation driver/reference with structure, line and energy capital disclosed; keep flags tied to recomputed profit. | Protected-only driver reaches terminal state with a disclosed margin. | Mislabeled graded lots fail the reference check. | — |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.
