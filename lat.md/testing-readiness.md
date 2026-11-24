# Testing readiness

Failure-path audits record how guards and long-horizon systems actually behave under adversarial or stressed operator input.

The fifteen provider-free, fixed-seed audits in [[testing-readiness/README.md]] follow the prompts in [[testing_prompts/README.md]]. Each folder holds one document per scenario area plus a severity-ranked `findings-and-fixes.md`; proposed fixes are prose only and were not implemented by the analysis pass. See [[agent-readiness]] for the production persona audits and [[agent-readiness-v2]] for their re-run.

## Guard coverage

The audits distinguish designed rejections from silent successes and from opaque crashes.

Several documented gates are unguarded in the current tree: sprayer changeover residue is never written after work-order completion, off-label sprays are priced rather than blocked, never-filed obligations post no fines, and invalid work-order transitions are classified as harness faults. Other guards hold: the shared bankruptcy predicate, idempotency key construction, transactional batch state rollback, 3-strike phase locks with `lockedUntilPhase`, canonical RNG stream isolation, and golden run hashes. See [[simulation#Farm state and invariants]] and [[tools#Dispatcher sessions]] for the intended contracts.

## Stress horizons and comparability

Multi-year, ruleset, and extreme-event probes expose where state does not carry forward or cannot be staged.

Carry-over and upkeep ages are keyed to crop-year day and reset at the year boundary; `standard` state hashes differ when flags are stated explicitly; and event mitigation is advisory only — the calibrated extreme pack is live in [[src/farmbench/engine/events.ts]], while [[src/farmbench/engine/events.ts#scoreEventResponse]] is published through the emergency-response tool but its response score is never folded into the scored outcome. These findings are recorded against [[scheduler#Carry-over and resume]], [[architecture#Rulesets and comparability]], and [[events-markets#Events]]. Every finding is cross-checked against [[agent-readiness-v2/README.md]], which also records which older defects are now fixed in the current tree.
