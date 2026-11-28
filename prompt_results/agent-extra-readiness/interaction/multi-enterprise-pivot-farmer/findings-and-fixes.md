# Findings and fixes — multi-enterprise pivot farmer (current source)

Severity: HIGH = claimed pivot mechanic cannot work; MEDIUM = works but coverage/visibility
gap; LOW = clarity.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | MEDIUM | `buy_land` cannot grow `activeDomains` | source-verified + runtime-probed |
| 2 | MEDIUM | Capability map has no `bees`/`farm` row | source-verified + runtime-probed |
| 3 | MEDIUM | `assertSameSystemSet` skipped for explicit systems | source-verified |

## MEDIUM-1 — Land purchase cannot activate a domain
`active-domains.ts#activeDomains:11-35` has no `land` domain; land tenure lives in
`state.land.parcels`. Seed-1 probe `buy_land {parcelId:'river_bottom_80'}` →
`INSUFFICIENT_FUNDS` (42,432,000¢ vs 10,000,000¢); success would still leave domains
unchanged. **Fix:** add a `land` domain keyed on an owned parcel plus a capability row, OR
amend the persona/docs to state land changes tenure inside `farm`. Add financing before
probing land at seed 1.

## MEDIUM-2 — No capability row for `bees` or `farm`
`active-domains.ts:16-18` activates `apiary` and `bees` together; `domainCapabilityMap:49-107`
has seven rows, none for `bees` or `farm`. Probe after bee establishment showed `bees`
active with no matching capability row. **Fix:** add rows keyed on `state.apiary` and
`state.fields`; keep `assertDomainCapabilities:110-118` as the sole consumer.

## MEDIUM-3 — Set equality caller-dependent
`tick.ts#assertSameSystemSet:113-127` fires only when `expected !== undefined`
(`runTick:87-89`); `facade.ts#endPhase:300-302` resolves `expected` only when
`systems === undefined`. **Fix:** compute `standardSystemNames(defaultOptions)`
unconditionally and pass as `expected` by default.

## Now fixed (removed from active findings)
- **LOW — plan baseline not in `Observation`:** `Observation.farmPlan` and `capabilities`
  now exist (`observe.ts:1743-1745`, populated 2541-2542) — source-verified + runtime-probed.

## Non-findings (verified working)
- `recordFarmPlan` amendment is real and queryable (`revision 1`, `supersedes`) — runtime-probed.
- Concrete tools `manage_bees establish` and `buy_machine` mutate state and post cash — runtime-probed.
- `buy_livestock` is registered/routed; the probe's `BATCH_BELOW_MINIMUM` is a valid minimum-batch rule.
- `createStandardSystems` never reads active domains; the standard session set is stable.
- `assertStateInvariants` has live callers on run creation, restore, and validated Night close.
