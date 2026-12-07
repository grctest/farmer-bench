# Stage 11 - Failure modes and recovery

## Stage question

Do the distinct failures (duplicate enable, out-of-range setpoint, controller fault, disease outbreak, invalid beneficial release, flood-damaged structure, double sale) each have a specific non-destructive rejection code and a recovery path; and does `assertStateInvariants` prevent a climate seam being sold as a structure, double sale, and inconsistent crop/energy state across a tick?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Failure | Code and location | Recovery | Evidence class |
|---------|-------------------|----------|----------------|
| Duplicate enable | `ALREADY_CONTAINED` (`greenhouse-climate.ts:118-120`) | use existing seam / disable first | source-verified |
| Out-of-range setpoint | `VALIDATION_ERROR` (`greenhouse-climate.ts:192-201`) | resend valid value | source-verified |
| Controller fault | `CONTROLLER_FAULT` (`greenhouse-climate.ts:186-191`) | `manage_greenhouse action=service` | source-verified |
| Disease outbreak | no hard rejection; alert + quality loss (`greenhouse-climate.ts:682-689`) | lower humidity, release beneficials | source-verified |
| Invalid beneficial | `INCOMPATIBLE_BENEFICIAL` / `VALIDATION_ERROR` (`greenhouse.ts:142-156`) | choose a compatible species | source-verified |
| Flood-damaged structure | storm fields on structure; repair via `repair_structure` | protect + repair | source-verified |
| Double sale | second `sell_structure` returns `UNKNOWN_STRUCTURE` (`structures.ts:427-431`) | none needed | source-verified |
| No owning structure | invariant throws (`invariants-extra.ts#assertGreenhouseState`) | rebuild structure | source-verified |

## Full trace

1. **Public tools** - `manage_greenhouse`, `sell_structure`, `repair_structure`, `protect_assets`.
2. **Schema** - action-specific keys.
3. **Handler** - each rejection returns the original `state` and a specific code.
4. **Engine mutation** - none on rejection.
5. **Scheduler/Night** - fault/disease progress; invariants run from the dispatcher (`src/farmbench/runner/dispatcher.ts`).
6. **Observation** - alerts and status `nextTool`.
7. **Ledger/NAV** - no posting on rejection.
8. **Invariants** - `assertStateInvariants` on post-invoke state.

## Source-verified specifics and gaps

- Rejection paths are non-destructive and name the enabling tool.
- **Gap**: a "disease outbreak" has no dedicated rejection code or treatment tool beyond humidity control and beneficials; it is an outcome, not an action failure.
- Invariants enforce structure ownership of a climate seam and bound all climate fields; they do not directly assert "not sold as structure", but the sale path clears the seam so the invariant would catch an orphaned seam.
