# Verification — `neighbour-creek`, Cedar Creek water body

## Persona and scope

- Seed `scenario-nuisance-complaint`; scenario `nuisance-complaint-year` (driver
  `nuisance_complaint`, 365 days, `src/farmbench/runner/scenario-library.ts:190–197`);
  ruleset/config `standard`; opening `default home-place farm` with the shipped
  neighbour catalog; horizon 365 days / 4 phases / 1,460 ticks.
- Stakeholder strictly `neighbour-creek` (Cedar Creek, `water_body`, 0.4 km
  south, `water_body: true`). Workers are treated as capacity only; the
  landlord, food bank, co-op, buyers, processor and regulator are out of scope
  except where the creek's seam touches them (none materially).

## Method (source-first)

1. Read the permitted design docs first: all non-test `lat.md/*.md` (notably
   `community-welfare.md`, `land-water.md`, `marketing-channels.md`,
   `compliance-trade.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
   `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and
   `CHANGELOG.md`. Excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`,
   `deferred/`.
2. Derived findings from current source before consulting the prior report; the
   prior folder was read only as a historical lead (it contained one Low finding
   and no stage detail).
3. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeTool` → handler → engine mutation → scheduler/Night → observation →
   ledger/scoring → invariants. Searched for callers of every named helper.
4. Resolved every `src/...ts#symbol` citation in the prompt file against the
   current tree; all exist (some as private helpers, noted in the stages).

## Symbol resolution check

| Prompt-cited symbol | Resolved in current source |
|---|---|
| `catalog/data/community/neighbours.json` | yes — `neighbour-creek` row (water_body, 0.4 km south, `water_body: true`, standing 50) |
| `catalog/data/community/landlords.json` | yes — `landlord-hansen` only (out of scope for creek) |
| `reputation.ts#COUNTERPARTY` | yes (16–40); no `neighbour*` member |
| `reputation.ts#DEFAULT_REPUTATION_SCORE` | yes (65) = 50 |
| `reputation.ts#reputationBand` / `#reputationPriceMultiplier` / `#reputationTermsMultiplier` / `#adjustReputation` | yes (93–100 / 103–106 / 109–111 / 196–249) |
| `reputation.ts#recordCommunityReputation` | yes (444–458), key `neighbour:<id>` |
| `reputation.ts#landlordReputationKey` | yes (161–177) |
| `community.ts#WATER_SETBACK_MIN_DISTANCE_M` / `#WATER_SETBACK_NEIGHBOUR_ID` / `#waterSetbackGate` | yes (914 / 913 / 916–952) |
| `water-rights.ts#fieldSetbackDistancesFromFeatures` | yes (1503–1516) |
| `observe.ts#buildObservation` | yes (4013) |
| `tick.ts#runTick` | yes (83–120) |
| `scoring.ts#scoreFarmRun` | yes (consumes `environmentalQuality.totalCents`, incl. `standingCents`) |
| `state/invariants.ts#assertStateInvariants` | yes (127); calls community/standing hub (62, 113) |

## Evidence classes used

- **source-verified:** identity, registry/phase/schema, handler → mutation →
  Night caller → observation → ledger/NAV → invariants, and the open caveats.
- **source-derived arithmetic:** NAV standing effect `(standing − 50) × 400`
  cents (`scoring.ts:414, 629–653`); magnitude-1 complaint debit −12
  (`complaintStandingDelta`, `community.ts:191–198`) → ≈ −4,800 cents NAV;
  on-time equipment return +5 (`registry/community.ts:1360–1367`) → ≈ +2,000
  cents.
- **committed-artifact:** `nuisance-complaint-year` scenario definition;
  catalog event ids (`events.json:122, 140`) with 2–3 tick windows.
- **historical:** prior report in this folder (one Low finding) and the
  operator's post-remediation note; both re-derived, not trusted for status.
- **not re-probed:** fixed-seed dispatcher execution, 365-day terminal state,
  and concrete seeded complaint outcomes (no authorization). The word
  "fabricated" in NCR-A1 refers to source behaviour, not a runtime observation.

## What was NOT done

- No `bun test`, `npm test`, check chain, CI, or test harness of any kind.
- No live model/provider API call.
- No fixed-seed dispatcher probe (explicit operator instruction); runtime
  behavior is marked not re-probed throughout.
- No modification to source, tests, catalogs, config or `lat.md/`; only the ten
  report markdown files in `prompt_results/entity-readiness/workers/neighbour-creek/`
  were written (overwriting the prior audit).

## Resolved-since-prior-audit confirmation

Re-verified as still fixed in current source (see
`findings-and-fixes.md` for exact symbols): per-role wage bands, overtime
multiplier, `orderHours = 0` at Night, named-lessor standing in NAV,
supplier/buyer standing, certification gates, foreman critical override,
delegated spend bound, and `regulatorStandingView` on the observation path.
The three open caveats were re-checked: NC-M1 → NCR-A2, NC-M2 → NCR-A3,
NC-M3 → NCR-A1 (all open). NC-L1..L2 are landlord-audit findings and out of
scope here.
