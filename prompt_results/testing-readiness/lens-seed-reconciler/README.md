# The lens-seed reconciler

Documentation-versus-artifact audit of the counterfactual lens harness. The artifact (`docs/reference/scripted-year-baseline.json`) is treated as authoritative over prose. This is an audit, not a production strategy.

**Runtime not re-probed**: no lens counterfactual, scripted year, check chain, dispatcher probe or model provider was executed. Every claim below is read from the committed artifact or source.

Fixed setup for any future replay: the seeds recorded in the artifact (`1`, `2`, `3` for the reference attempts; `3` for every lens pair), current ruleset, 365-day reference year.

## Overall verdict

**Partially consistent.**

- The artifact is internally coherent: three reference attempts, all `profitable: false`; 120 lens pairs, all on seed `3`, all `pass: true`, all deltas strictly positive, no arm pair has identical careful/control hashes, and every lens id is unique.
- `validity-evidence.md` and `scoring.md` agree with it: all three seeds lose money, seed 3 is only the fallback, and the 120 lenses are recorded on seed 3.
- The claim that the harness grades only profitable seeds is not what the code does: with no profitable seed it grades fallback seed 3, which the artifact shows is unprofitable.
- The 120 lenses are not 120 independent probes: they collapse to 62 unique careful/control hash pairs (77 lenses sit in a duplicate group).
- `scripts/check-reference-year.ts` requires a profit line in `README.md` that no longer exists there.
- The two conflicting documents named by the prompt (`lat.md/environmental-sales-remediation.md`, `lat.md/agent-readiness.md`) are absent from the working tree; only out-of-scope cache copies remain.

Severity counts: Critical 0 / High 0 / Medium 2 / Low 5.

## Documents

- [seed-selection.md](seed-selection.md) - which seed is graded and why
- [lens-artifact-reconciliation.md](lens-artifact-reconciliation.md) - per-lens flags, delta signs, hashes, duplicates
- [doc-reconciliation.md](doc-reconciliation.md) - which prose claims are right or wrong, and the artifact entry that settles each
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with symbol-level fixes
- [verification.md](verification.md) - what was and was not verified

## Design references

- `lat.md/validity-evidence.md#Counterfactual lens harness`
- `lat.md/scoring.md#NAV and counterfactual evidence`
- `lat.md/validity.md#Publication gates`
- `lat.md/scripts-and-tooling.md`
