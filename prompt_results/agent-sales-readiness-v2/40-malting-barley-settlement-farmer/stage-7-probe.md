# Stage 7: Probe

Sell an in-spec and an out-of-spec lot under `--seed 1`; compare the cash delta.

## Design intent

lat.md/validity-evidence#Baselines: fixed-seed evidence of the premium vs discount.

## Source-verified evidence

- Static evidence: `markets-specialty.ts:1524-1547` derives a +150c contract price vs −40c feed price and passes `specsMet` from the persisted report; `logistics.ts:1689-1695` mirrors it.
- No completed runtime probe (CLI EIO — README Probe note); no cash delta is claimed.

## Verdict

BLOCKED — code paths verified, runtime delta not observed.

## Finding (MEDIUM)

The requested in-spec vs out-of-spec seed-1 cash comparison was not obtained.

**Evidence:** CLI EIO attempts in README; static price split at markets-specialty.ts:1524-1547

**Fix:** On a clean mount, set up two barley lots with in-band and out-of-band persisted `harvestReport` values, settle both via `settle_specialty_contract`, and record the cash delta.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
