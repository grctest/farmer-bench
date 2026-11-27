# Stage 7: Probe

Run a reserve-met and a reserve-failed auction under `--seed 1`; compare cash and herd.

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- Static evidence only: `registry-livestock-depth.ts:375-418` for the sold branch and `:384-390` for the unsold branch; no runtime probe completed (README Probe note).

## Verdict

BLOCKED — the cash/herd comparison was not observed; no result claimed.

## Finding (MEDIUM)

The required seed-1 reserve comparison could not be run.

**Evidence:** CLI EIO attempts in README; static branches at registry-livestock-depth.ts:375-418

**Fix:** On a clean mount, call `manage_livestock action:auction` twice with reserves above and below the seeded bid ladder and record cash, herd and ledger deltas.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
