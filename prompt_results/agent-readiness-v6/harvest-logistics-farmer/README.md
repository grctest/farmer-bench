# Harvest-logistics farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `manage_harvest` is one registry entry in `field_work` at `M/A/E`; its `cart`, `crew`, `straw` and `status` actions reach real handlers, cart and crew records are bounded and deduplicated by `uniqueNoticeId`, crew booking rejects overlapping windows and insufficient cash and posts a balanced `contractor_expense`/`cash` ledger entry, and `hire_contractor`/`cancel_contractor_booking` reach the capacity-based contractor market and reputation. However two advertised coordination effects are advisory-only in current source: `starvationRisk` and `strawFate` have no production caller, and the Night settlement helper `settleDueContractorBookings` has no live caller, so future contractor bookings never charge cash, release capacity or create executable field work. Technical support is therefore partial, not complete.

## Economic viability (not verifiable from source)

Not verifiable from source. No 365-day seeded dispatcher run was executed for this persona, so neither persona profitability nor the claim that coordination beats a starved/overlapping baseline can be established. The published reference (`docs/reference/scripted-year-baseline.json`) is a committed artifact for the scripted driver, not evidence for this narrow persona; its profitable flag is validated bidirectionally against recomputed profit, and only seed 3 is profitable while seeds 1-2 are unprofitable.

## Scope

The narrow harvest-coordination persona: grain-cart assignment, fixed-price custom-crew booking, and straw-fate calls, traced across a 365-day horizon under `standard` rules. Combine tuning, drying, marketing, custom work sold to neighbours, and farm/home life are out of scope. No fixed seed/ruleset/opening scenario was executed; the audit is source-only.

## Method and evidence labels

Read the prompt in full, all non-test design docs and implementation-map docs, root README/CHANGELOG, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched all callers of `starvationRisk`, `strawFate`, `logisticsFor`, `settleDueContractorBookings`, `bookContractor` and the cancellation helper. Prior `agent-readiness*/` reports were not consulted as authority. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labeled **runtime-probed**.

## Severity counts

Critical 0; High 2; Medium 3; Low 1. Severity is source-derived; a concurrent remediation stream may close any item mapped to A1-A16, so re-check live source before claiming an item remains open.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Grain carts | [stage-2-grain-carts.md](stage-2-grain-carts.md) | Partially functional |
| 3 | Custom crews | [stage-3-custom-crews.md](stage-3-custom-crews.md) | Partially functional |
| 4 | Standing effects | [stage-4-standing-effects.md](stage-4-standing-effects.md) | Partially functional |
| 5 | Straw fate | [stage-5-straw-fate.md](stage-5-straw-fate.md) | Not functional for residue accounting |
| 6 | Cost settlement | [stage-6-cost-settlement.md](stage-6-cost-settlement.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues


- **H-33-1 (High):** `settleDueContractorBookings` is defined but has no caller in `src/`; future `contractor_booking` scheduled items are never charged, removed, or converted to field work at Night.
- **H-33-2 (High):** grain-cart `starvationRisk` and field `strawFate` are advisory records with no scheduler, residue, nutrient or yield caller; stopping combine starvation / residue accounting is not implemented.
- **M-33-3 (Medium):** `manage_harvest action=cart` accepts a caller-authored `cartCapacityBu` (default 250) with no link to a real machine; multiple carts can be assigned to one order.
- **M-33-4 (Medium):** `manage_harvest action=crew` posts a fixed cost but does not create executable field work and has no contractor-market capacity or reputation coupling.
- **M-33-5 (Medium):** `manage_harvest action=crew` posts no contractor reputation, so the advertised standing feedback exists only on the `hire_contractor`/cancel path.
- **L-33-6 (Low):** `lat.md/tool-domains.md` understates `DRY_RUN_DOMAINS` (it now includes field_work, livestock, apiary, operations, scheduler, leases).

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
