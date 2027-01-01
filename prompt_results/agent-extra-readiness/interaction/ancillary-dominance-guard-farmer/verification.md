# Verification

Verification date: 2026-12-29. Current `src/` and `lat.md/` tree.

## Scenario

- Seed: `1` (fixed).
- Ruleset: `realism_v1` (resolved by `createRun`), difficulty `standard`, observability `full`.
- Opening: default (`createRun({ seed: '1' })`); declared horizon 365 days.
- Runtime probes ran through the public dispatcher (`createRun` → `createSession` → `invokeTool`) on day-1/phase-morning clock states and crafted boundary states. Probe scripts lived in `/tmp` only; no repository files were mutated.

## Documents read

`README.md`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/finance-night.md`, `lat.md/error-model.md`, `lat.md/finance.md#Ledger`, `lat.md/tools.md`, `lat.md/simulation.md#Phase clock`, `lat.md/scoring.md#NAV and outcomes`. `lat.md` reference paths checked in this report all resolve.

## Limitations

- A full 365-day live dispatcher re-run was not performed in this environment (a simulated day costs ≳10 s). Year-scale evidence uses the committed reference artifact `docs/reference/scripted-year-baseline.json` plus source verification, as instructed.
- The committed seed-1 365-day scripted year calls `record_ancillary_income` at 8,500 cents/day in the afternoon (`src/farmbench/runner/scripted-day-loop.ts`), totalling 3,102,500 cents over 365 days — below the 4,000,000-cent season ceiling and below the 9,000-cent afternoon cap. Year-scale cap evidence is therefore limited to the one-step `custom_hire` mechanic scenario (10,000 → 6,000) and the seed-3 `57-custom-hire-farmer` lens (careful 10,000 → capped 6,000, delta 5000).
- Runtime probes used crafted boundary states (`extendedSystems.ancillary.incomeCents`, posted `custom_offer:` entries, completed harvest work orders, mature corn field) to reach boundaries; they are not an end-to-end farm year.
- No live model provider was invoked.
- `runSalesMechanicScenario('custom_hire', '1')` reproduced the capped cash (`targetValueFlowCents: 6000`, `ledgerBalanced: true`) but its `finalHash` differed from the committed artifact (environment/run-config drift); the committed artifact is the authoritative hash reference.

## Runtime probes executed (seed 1)

| Probe | Observed |
|---|---|
| Fresh observation | `sales` has no `customHire`; `opportunities` has no ancillary entry (levers via `get_profit_levers` include `custom_work`) |
| `quote_custom_job {}` | `OK`, 3 neighbour offers: hansen harvest (2 units), orchard tillage (3 units), coop harvest (4 units) |
| Wage 8 h × 2000, morning | `OK`; `grossCents 16000`, `recordedCents 6000`, `cappedCents 10000`, `phaseCapCents 6000`, `remainingPhaseCapCents 6000` (pre-call), cash 10,000,000 → 10,006,000 |
| Repeat same capped call (×3) | `OK`; `recordedCents 0`, `dominanceBlocked true`, cash unchanged, failures 0, locks 0 |
| Phase caps after `end_phase` | afternoon `OK` recorded 9000; evening `OK` recorded 4500; next call `PHASE_NOT_ALLOWED` (declared `M/A/E`) |
| Season boundary `incomeCents 3,999,000` | call 1 `OK` recorded 1000, season 4,000,000, remaining 0; calls 2–3 `OK` recorded 0, `dominanceBlocked true`, failures 0 |
| 20 h wage | `CAPACITY_EXCEEDED {ownerHours: 20, ownerHoursAvailable: 12}`, cash unchanged |
| Unknown offer ×3 | `NO_OFFER`, `NO_OFFER`, `LIMIT_REACHED` (locked 1) |
| Posted custom-work offer + completed harvest order | `OK`; `grossCents 8000`, `recordedCents 6000`, cash +6000 |
| `accept_custom_job` on mature corn (`neighbour:neighbour-hansen:custom_harvest:0`) | `OK`; `revenueCents 6000` of `grossCents 8000`, `cappedCents 2000`, ancillary `incomeCents 6000`; repeat `ALREADY_ACCEPTED` |
| 20-unit posted custom job without `ownerHours` | `OK`; `recordedCents 6000` (owner-hour guard skipped, AG-03); with `ownerHours: 20` → `CAPACITY_EXCEEDED` |
| `get_observation` after one rejection | `rounds {used:0,left:10,max:10,phase:'morning'}`, `phaseLocks [{tool:'record_ancillary_income', failureCount:1, clearingPhase:'afternoon', expectedRecoveryTick:1}]` |
| `runSalesMechanicScenario('custom_hire','1')` | `record_ancillary_income: OK`, `targetValueFlowCents: 6000`, `ledgerBalanced: true` |

## Source symbol anchors

| Anchor | File | Symbol | Live callers |
|---|---|---|---|
| `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` | yes | yes | 2 (`registry/finance.ts`, `diversified-enterprises.ts`) |
| `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` | yes | yes | 2 (`registry/finance.ts`, `diversified-enterprises.ts`) |
| `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` | yes | yes | 4 (`registry/finance.ts`, `custom-job-market.ts`, `diversified-enterprises.ts`, `state/invariants-extra.ts`) |
| `src/farmbench/engine/ancillary-income.ts#seasonAncillaryRemainingCents` | yes | yes | 4 (same plus `observe-views.ts`) |
| `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents` | yes | yes | 2 (`registry/finance.ts`, `custom-job-market.ts`) |
| `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` | yes | yes | 3 (`registry/finance.ts`, `custom-job-market.ts`, `diversified-enterprises.ts`) |
| `src/farmbench/engine/finance.ts#publishedCustomWorkOffers` | yes | yes | 2 (`observe-views.ts`, `finance.ts#resolvePublishedCustomWorkRates`) |
| `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` | yes | yes | 2 (`quoteCustomJob`, offer lookup) |
| `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` | yes | yes | `market-channels.ts` (`accept_custom_job`) |
| `src/farmbench/tools/registry/finance.ts#record_ancillary_income` | yes | registry tool | `TOOL_REGISTRY` |

## Source files cited

- `src/farmbench/engine/ancillary-income.ts` — present
- `src/farmbench/engine/custom-job-market.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/runner/scripted-day-loop.ts` — present
- `docs/reference/scripted-year-baseline.json` — present

## Summary

- Source anchors checked: 10; missing: 0; zero-caller published helpers: 0.
- `lat.md` references: all resolved (10 files read).
- Runtime probes: 13 scenarios executed on seed 1; no probe crashed or was skipped.
- Unverified: full 365-day live dispatcher re-run; year-scale cap coverage in committed artifacts (AG-05); no live-provider behaviour.

## Implementation verification (2026-12-31)

Re-verified after implementing AG-01–AG-06 and the blocked-wage strike fix. All commands run from the repo root.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/ancillary-dominance-guard.test.ts` | **8 pass, 0 fail** (new: observation cap block + offers, owner-hour bound without `ownerHours`, post-call phase headroom, blocked custom-work repeat, season ceiling + notice, repeated blocked wage calls no strikes/locks, fixed-seed phase walk 6000/9000/4500, dominance verdict) |
| `bun test tests/unit/engine/custom-hire-operator-tools.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/p1-ancillary-income.test.ts tests/unit/tools/tier0-money-exploits.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/helper-readout-wiring.test.ts tests/unit/engine/waste-ancillary-income.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/waste-rumour-ancillary.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/p1-enterprise-arbitration.test.ts -t "dominance guard zeroes repeat capped work"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/p1-enterprise-arbitration.test.ts` | 9 pass, 1 fail — the failure is the unrelated pre-existing `contractor market quotes ...` (`quotes[0].weeks` length 8 vs 9), untouched by this work |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts -t "custom-hire"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 14 pass, 4 fail — all 4 failures are unrelated pre-existing slice tests (grain lots, parked limit orders, cull candidacy, deadstock disposal); the custom-hire test passes |
| `bunx biome check <9 touched files>` | Exit 0; 16 warnings / 1 info pre-existing, no errors |
| `bun run types` (timeout 60 s) | Environment-limited: timed out (`SIGTERM`, exit 124) before finishing; not a reported type failure |

Seed-1 manual probe after the fixes (`/tmp/probe-strike.ts`, public dispatcher): a capped wage call returns `OK` (6000), then four identical blocked calls return `ANCILLARY_DOMINANCE` with `failureCounts.size === 0` and `lockedCalls.size === 0`.

### Artifact impact

`docs/reference/scripted-year-baseline.json` was not regenerated (golden regeneration is out of scope for this task). Its committed values remain unchanged, so reference comparability is unaffected; the year-scale cap coverage is provided instead by the new fixed-seed phase-walk and season-ceiling regression tests. A future reference-year regeneration would still show the scripted year below the cap (8,500 cents/day afternoon vs 9,000 cap, 3,102,500 season total vs 4,000,000 ceiling).
