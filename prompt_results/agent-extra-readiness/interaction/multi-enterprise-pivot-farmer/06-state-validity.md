# Stage 6 — State validity

**Question:** after the pivot, does state still pass invariant checks with no
partial fields, as `lat.md/simulation.md#Farm state and invariants`
(`simulation.md:33-39`) and `lat.md/invariants.md` require?

## Source trace (file#symbol + live caller chain)

- **Every tick, cheap tier.** `src/farmbench/engine/tick.ts#runTick` always calls
  `assertSummaryInvariants(current)` after the systems run (`tick.ts:105-109`) and
  the full `assertStateInvariants(current)` when `options.validate ?? true`
  (`tick.ts:116-118`).
- **Season cadence.** `src/farmbench/engine/facade.ts#endPhase` resolves
  `validate = options.validate ?? (run.validateAlways === true ||
  run.state.clock.phase === 'night')` (`facade.ts:329-332`) and, when true, runs
  `assertStateInvariants(run.state)` and `assertDomainCapabilities(run.state)` on
  the pre-tick state (`facade.ts:332-335`) before `runTick`. This matches the
  documented night-only full scan (`simulation.md:23`, `tick.ts:66-73`).
- **Boundary and writer gates.** `src/farmbench/engine/facade.ts#createRun`
  (`facade.ts:218-220`) and `#restoreRun` (`facade.ts:278-280`) both run
  `assertStateInvariants` + `assertNoCatalogReferences` +
  `assertDomainCapabilities`; `#applyFieldZones` (`facade.ts:378-385`) does the
  same for the one atomic zone writer.
- **Pivot-specific gate.** `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`
  (`active-domains.ts:154-163`) iterates `domainCapabilityMap` and throws if an
  enabled domain lacks its proving state. After `buy_livestock`, `manage_bees
  establish` and `buy_machine`, the corresponding `enabled` rows have
  `present:true` (the same arrays the tools append to), so the gate passes —
  no partial/stranded domain.
- **Ledger/field completeness.** Each stage-3 tool writes its ledger lines and
  state atomically in a single returned object: `leases.ts#buy_land` posts
  land/cash/term_loan and records purchase basis (`leases.ts:893-966`);
  `registry-livestock-bees.ts:303-354` creates a full apiary record (colony id,
  health, population, value) plus ledger; `machinery.ts:1165+` creates a full
  machine record. There is no "half a domain" seam for these three legs.

## What works

- The fail-fast invariant hub is reached on night close and on every snapshot
  read; the cheap summary tier catches cash/ledger drift on the introducing tick.
- `assertDomainCapabilities` is a genuine runtime gate with live callers in
  `facade.ts` (not a published-only helper), and it validates the post-pivot
  domains using the same state the purchases wrote.
- The land purchase sets all parcel fields (tenure, acres, soilClass, market
  value, optional mortgage) and a matching field and ledger entry
  (`leases.ts:935-969`), so it does not create a malformed land row.

## What is broken or missing for an agent

- No state-validity defect specific to the pivot was found. The residual risk is
  observability, not validity: because `land` has no domain/capability row (F2),
  `assertDomainCapabilities` cannot prove a "land domain" is configured — the
  invariant gate simply has nothing to check for that leg. This is a coverage
  gap, not an invalid state.
- Full validation is night-only on the default season (`facade.ts:329-332`), so a
  malformed mid-day mutation would only be caught at the next night close; the
  summary tier covers the cheap cases in between. This is the documented,
  intentional cadence (`simulation.md:23`), not a finding.

**Verdict for this stage:** state validity holds; no finding.

**Evidence:** source-verified. Runtime not re-probed.
