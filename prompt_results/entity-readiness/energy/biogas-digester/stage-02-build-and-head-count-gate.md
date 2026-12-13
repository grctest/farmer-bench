# Stage 2 - Build and head-count gate

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `buildDigester` refuse below 100 head, charge 2,000,000c once, create a NAV-bearing structure, post nothing on failure, and reject a second build specifically?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `build_digester` (`markets`, `M/A/E`), order 133 (`diversification.ts:322`). |
| Handler | `:331-345` calls `buildDigester(state, state.clock)`. |
| Engine | `buildDigester` (`diversified-enterprises.ts:1078-1211`). |
| Head gate | Total herd head; below `DIGESTER_MIN_HEAD` -> `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `navDeltaCents: digesterNavDeltaCents()`, `enablingTool: buy_livestock` (`:1082-1094`). |
| Power gate | `powerAvailable` false -> `PRECONDITION_FAILED`, `reason: 'power_unavailable'`, `enablingTool: buy_automation`, `secondaryEnablingTool: refuel_generator` (`:1095-1105`). |
| Duplicate | `digesters.length > 0` -> `ALREADY_BUILT` (`:1107-1109`); replay once keys -> `ALREADY_BUILT` (`:1133-1141`). |
| Cash | `INSUFFICIENT_FUNDS` with required/cash/annual revenue (`:1111-1121`). |
| Postings | Capital `equipment`/`cash` under `digester-capital:<lifecycle>` (`:1142-1151`); decommission `losses`/`accounts_payable` = 200,000c under `decommission-book:` (`:1152-1169`). |
| Persisted state | `DigesterState` (installed stamp, capital, annual revenue, liability) and structure `{ id, name: 'Anaerobic digester', capacity: head, capacityUnit: 'head', condition: 100, resaleValueCents: 1,200,000 }` (`:1125-1132`, `:1180-1190`). |
| Invariants | Digester id uniqueness, non-negative revenue/capital/liability, `lastSettledYearIndex >= installedYearIndex` (`invariants-extra.ts:303-331`). |
| Observation | Digester status block; `navDeltaCents` in build data. |
| Ledger / NAV | Balanced postings; structure + payable reach NAV. |
| Exact symbols | `buildDigester`, `digesterNavDeltaCents`, `decommissionBookingOnceKey`, `nextDiversifiedAssetId`. |

## Trace

1. Head gate, power gate, duplicate gate and cash gate all run before any posting; each refusal returns the original state.
2. On success the capital and liability post once, the digester record and the structure are appended together.
3. A second call is refused `ALREADY_BUILT`; a replayed ledger is refused by the once keys.

## What holds

- Specific, non-destructive refusals with recovery tools.
- Once-only capital and liability.
- Real NAV-bearing structure that cannot be sold separately while the digester exists (`structures.ts:129-137`).

## Gaps

- The advertised `navDeltaCents` is 0 while the build moves holding NAV by -1,000,000c (EN-BG-02).
- The head gate is a build-time snapshot; nothing re-checks feedstock afterwards (EN-BG-01).
- The structure capacity is the build-time head and never refreshes (EN-BG-07).

## Finding links

EN-BG-01 (Medium), EN-BG-02 (Medium), EN-BG-07 (Low).
