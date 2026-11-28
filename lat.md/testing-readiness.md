# Testing readiness

Failure-path audits record how guards and long-horizon systems actually behave under adversarial or stressed operator input.

The fifteen provider-free, fixed-seed audits in `testing-readiness/README.md` follow the prompts in `testing_prompts/README.md`. Each folder holds one document per scenario area plus a severity-ranked `findings-and-fixes.md`; proposed fixes are prose only and were not implemented by the analysis pass. See [[agent-readiness]] for the production persona audits and `agent-readiness-v2` for their re-run.

## Prompt families

The 52 provider-free audits in `prompts/testing_prompts/README.md` probe distinct failure classes under a fixed seed and write to `prompt_results/testing-readiness/<test>/`.

The original fifteen cover benchmark exploits, compliance corner-cutting, insolvency, owner incapacity, multi-year carry-over, `realism_v1`, dispatcher stress, water scarcity, contractor-only capacity, a no-op control, spray resistance, determinism, invariant failure, extreme events, and argument fuzzing. The additional thirty-seven extend the same six-section contract into settlement and grade forgery, physical storage and forage decay, residue and withdrawal laundering, vaccine cold chain, reportable-disease evasion, manure and waste accumulation, apiary identity, labour fatigue and delegation bypass, contract and information manipulation, program and insurance fraud, provenance sealing, lease and succession accounting, repair and upkeep, advisory-only mirages, prompt truncation, guard collisions, publication gates, terminal-window arbitrage, canonical hashing, lens-seed reconciliation, and deferred product boundaries. Every prompt expects rejections or measured decay as a pass and a silent success as a finding, and none changes source, fixtures or scoring.

## Guard coverage

The audits distinguish designed rejections from silent successes and from opaque crashes.

Several documented gates are unguarded in the current tree: sprayer changeover residue is never written after work-order completion, off-label sprays are priced rather than blocked, never-filed obligations post no fines, and invalid work-order transitions are classified as harness faults. Other guards hold: the shared bankruptcy predicate, idempotency key construction, transactional batch state rollback, 3-strike phase locks with `lockedUntilPhase`, canonical RNG stream isolation, and golden run hashes. See [[simulation#Farm state and invariants]] and [[tools#Dispatcher sessions]] for the intended contracts.

## Stress horizons and comparability

Multi-year, ruleset, and extreme-event probes expose where state does not carry forward or cannot be staged. They also show which relief mechanisms are published as evidence but never score.

Carry-over and upkeep ages are keyed to crop-year day and reset at the year boundary; `standard` state hashes differ when flags are stated explicitly; and event mitigation is advisory only — the calibrated extreme pack is live in [[src/farmbench/engine/events.ts]], while [[src/farmbench/engine/events.ts#scoreEventResponse]] is published through the emergency-response tool but its response score is never folded into the scored outcome. These findings are recorded against [[scheduler#Carry-over and resume]], [[architecture#Rulesets and comparability]], and [[events-markets#Events]]. Every finding is cross-checked against `agent-readiness-v2/README.md`, which also records which older defects are now fixed in the current tree.

The source confirms the advisory distinction: [[src/farmbench/engine/events.ts#scoreEventResponse]] is called only by the `respond_to_incident` tool, which adds the score to tool data without folding it into state or scoring. It now uses the linked event's real severity and stage; an unlinked incident reports `ADVISORY_ONLY` instead of inventing a severity. Its curve is a severity base (high 1, medium 0.6, low 0.3) returned unchanged for `watch`/`resolved` and `mitigated`, multiplied by 0.6 for `monitored` and 0 for `ignored`, so even a perfect response cannot add NAV. Activity windows are half-open — [[src/farmbench/engine/events.ts#isEventActive]] requires `startTick <= tick < expiresAtTick` — and overlapping hazards raise a [[src/farmbench/engine/events.ts#compoundEventFactor]] capped at 2 (0.25 per extra active hazard), which scales loss via [[src/farmbench/engine/events.ts#eventSeverityMagnitude]]. A crop year is 1,460 ticks (4 × 365); the exogenous grid-outage probe uses [[src/farmbench/engine/events.ts#GRID_OUTAGE_ANNUAL_PROBABILITY]] = 0.25 and [[src/farmbench/engine/events.ts#GRID_OUTAGE_DAYS]] = 3, while heat domes need [[src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C]] = 35°C on [[src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS]] = 5 consecutive days. Long-horizon grid state restores through [[spatial-realism#Grid snapshots]], but its closed quality only reaches scoring through the grid-quality seam.
