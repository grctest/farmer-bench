# 08 — Evidence and settlement

## Scope

Does a fixed-seed year show slots falling with condition and cost charged, or
is the fleet cosmetic?

## Method and limits

A full 365-day live dispatcher year is not practical here (≈8–15 s per simulated
day → 1–1.5 h per year). Year-scale evidence is therefore taken from:

1. the committed seed-1 / seed-3 reference artifacts, and
2. the fixed-seed (`--seed 1`) day-scale probes in `probes/`.

This limitation is recorded in [verification.md](verification.md).

## Year-scale reference evidence (`probes/probe-05-reference-artifacts.seed1.ts`)

From `docs/reference/scripted-year-baseline.json`:

- Seed-1 completed year: `openingNavCents: 35110638`, `terminalNavCents:
  12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`
  (`finalHash 362bcd64…`). The committed year baseline is a negative-NAV scripted
  run with no harvested crop lots — it is not a wear/lay-up feasibility proof.
- Machine-lens counterfactuals (seed 3):

| Lens | metric | deltaCents | carefulHash | controlHash |
|---|---|---|---|---|
| `cold-start-machinery-farmer` | nav | 349952 | 23e25ae8… | 5b0e8ee8… |
| `equipment-winter-lay-up-farmer` | nav | 349952 | 23e25ae8… | 5b0e8ee8… |
| `flood-machinery-emergency-farmer` | nav | 349952 | 23e25ae8… | 5b0e8ee8… |
| `50-machine-age-condition-farmer` | nav | 349952 | 23e25ae8… | 5b0e8ee8… |

`machineLensHashesIdentical: true` — all four share the **same** careful and
control state hashes and the same 349,952c delta.

Source confirms why: `src/farmbench/runner/lifecycle-drivers-environmental.ts`
`machineLens` (L550) is registered at L1034/1041/1048/1458 with the identical
pair `SOUND = {condition:95, resaleValueCents:500000}` and
`WORN = {condition:25, resaleValueCents:150000}` (L777-778). The lens transform
(`machineTransform`) only patches condition/resale statically; it never calls
`applyMachineLayUp`, `applyMachineWear` or the breakdown roll.

**Conclusion (F3):** the committed year-scale evidence does **not** isolate
lay-up, cold-start, flood or age; the four lenses are one collapsed counterfactual.

## Day-scale settlement evidence (seed 1)

| Check | Probe | Observed |
|---|---|---|
| Slots follow condition | probe-02 | condition 55→54.75 on a work tick; grounding at 30 drops slot 9→8 |
| Breakdown removes slot | probe-02 | 10→9, `outOfService` true, `readyTick` 8 |
| Slot returns on repair | probe-02, probe-04 | 9→10 after `readyTick`, `REPAIR_COMPLETED` |
| Purchase raises slot | probe-01 | 10→11 |
| Lay-up cost charged | probe-03 | 85,000c debit, 10 notices |
| Lay-up removes slot | probe-03 | 10→**0** and never returns within the year |
| Repair charged | probe-04 | 54,409c matches quote |
| Breakdown charged | probe-02 | **0c** |

## Settlement verdict

- The fleet is **not cosmetic**: condition, grounding, breakdown and repair all
  change the machine slot count used by dispatch, and manual repair/lay-up post
  real ledger entries.
- But year-scale settlement is **incomplete and misleading**: the lay-up
  mechanism zeroes capacity for the year (F1), breakdown repairs are free (F2),
  and the committed lens evidence is collapsed (F3).
- No double-charge was observed; `repair_machine` is once-keyed and
  `REPAIR_ALREADY_PENDING` blocks a duplicate pending claim.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1) + committed
  reference artifact (seed 1/3)
- Outcome: mechanic live, year evidence invalid for this lens
