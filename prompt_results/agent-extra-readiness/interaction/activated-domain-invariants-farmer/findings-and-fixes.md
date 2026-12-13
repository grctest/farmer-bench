# Findings and fixes - activated-domain invariants

Ranked Critical / High / Medium / Low. Every finding is source-verified by
`file:symbol` with its live-caller chain. No dispatcher probe was run in this
batch (runtime not re-probed); the fixed-seed probe design is in
`08-evidence-and-settlement.md`. Fixed setup for any future probe: `--seed 1`,
standard realism ruleset, 365 days.

Counts: 0 Critical, 0 High, 1 Medium, 4 Low.

---

## AD-01 - No standing-automation seam for apiary, bees or aquaculture

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** rule kinds `src/farmbench/engine/state/advanced-systems-state.ts:374-381`;
  asset profiles `src/farmbench/engine/automation-profiles.ts:65-177`;
  runner `src/farmbench/engine/automation.ts:498-560`; live caller
  `src/farmbench/engine/scheduler/index.ts:2236-2240`; apiary system
  `src/farmbench/engine/bees.ts:1066-...` (only phase branch at `1174`);
  aquaculture night pass `src/farmbench/engine/animal-enterprises.ts:807-812`.
- **Why:** the closed rule-kind set and asset profiles cover fields, livestock
  housing, storage, security and power only. `runNightAutomations` therefore
  can never act on a hive or a pond: those domains activate in state, but the
  automation slice of the coverage matrix is empty. Aquaculture has a real
  night pass (inside its tick system), apiary has no night-specific behaviour
  at all.
- **Exact fix:** either add `apiary_feeder` and `pond_aerator` asset kinds with
  profiles, rule kinds and `applyAutomationEffect` cases, or state the limit in
  `lat.md/scheduler.md:76-84` and in the domain docs so the guarantee is not
  implied.
- **Positive regression:** with an apiary feeder asset + enabled rule, a night
  tick emits `AUTOMATION_EXECUTED` for the hive and feeds it once.
- **Negative regression:** with no rule, no asset, or no power, the night state
  is byte-identical to today's `no_enabled_rule`/`power_unavailable` notes.

---

## AD-02 - `farm` and `bees` are published domains with no capability entry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/active-domains.ts:11-37` (publishes both)
  vs `49-108` (no rows); readers `engine/observe.ts:3668-3669`,
  `engine/observe-alerts.ts:1723`, `engine/facade.ts:220`, `280`, `338`.
- **Why:** the capability map is presented as the enabled/present report for
  every active domain, but two published domains have no row, so an agent cannot
  distinguish "no capability concept" from "capability disabled".
- **Exact fix:** add `farm` (enabled always, present always) and `bees`
  (enabled from `activeDomains`, present from `Array.isArray(state.apiary)`)
  rows, or stop publishing those names from `activeDomains`.
- **Positive regression:** after establishing bees, both `apiary` and `bees`
  rows report enabled and present.
- **Negative regression:** with no apiary both rows are disabled and no other
  row changes.

---

## AD-03 - `assertDomainCapabilities` cannot detect the failure it documents

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/active-domains.ts:110-118` vs the rows at
  `49-108`; doc `lat.md/state-model.md:41-45`.
- **Why:** for each row, `enabled` and `present` derive from the same state
  expression (for example `has('apiary')` and `Array.isArray(state.apiary)` both
  key on `state.apiary`), so the assertion only fires on a malformed seam, not
  on "a dependent system runs without its domain" as documented.
- **Exact fix:** either reword the doc to "detects a malformed domain seam", or
  compare the enabled domain set against the actual assembled tick systems
  (`assertSameSystemSet`) so a system running without its domain is detectable.
- **Positive regression:** a state with `apiary` removed but the apiary system
  assembled fails with a named domain.
- **Negative regression:** a healthy state still passes.

---

## AD-04 - No manure opportunity lever

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/profit-opportunities.ts:20-370`
  (catalog has no manure/MMP id; `grep manure` is empty); domain activation
  `src/farmbench/engine/active-domains.ts:26`.
- **Why:** a domain can be active while having no entry on the opportunity
  axis, which the prompt defines as a coverage gap.
- **Exact fix:** add a lever such as
  `{ id: 'manure_plan', label: 'File or update the manure management plan', tool: 'file_report', requires: 'an AU-threshold herd' }`
  with availability keyed on `manureManagementStatus`/`state.livestock`, and add
  matching availability/relevance cases (the load-time assertions enforce this).
- **Positive regression:** with a herd over the threshold the lever is visible
  and its enabling tool resolves.
- **Negative regression:** ids, order and availability of existing levers are
  unchanged.

---

## AD-05 - Only the `livestock` domain gates tools

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry.ts:967`, `974`;
  `src/farmbench/runner/dispatcher.ts:1188`; the only tool-level prerequisite
  value is `livestock` (for example `tools/livestock/livestock.ts:99`,
  `tools/registry/animal-care.ts:349`).
- **Why:** activating apiary, bees, machinery, storage, manure or aquaculture
  changes the published domain set but no tool availability, so domain coverage
  is display-and-invariant only for those domains - a metric that cannot change
  a decision.
- **Exact fix:** attach real `prerequisite` values to the enterprise tools
  (apiary, machinery, manure, aquaculture) or re-scope `activeDomains` as a
  display projection in `lat.md/state-model.md:41-45`.
- **Positive regression (if gated):** apiary tools disappear when the last
  colony is sold.
- **Negative regression (if re-scoped):** no tool availability changes.

---

## Non-findings / verified sound

- `assertStateInvariants` is unconditional and validates every real domain
  (`invariants.ts:122-211`); domains activated mid-season are checked on the
  next boundary.
- `visibleProfitOpportunities` recomputes from live state and is called by
  observation, prompt and `get_profit_levers` (`1031-1048`).
- `runNightAutomations` is live at night and executes only serviced, powered,
  rule-bound assets (`automation.ts:498-560`).
