# Verification - disaster-double-recovery farmer (re-run)

**Environment:** `/workspace/farmer-bench`, Bun 1.4.5, Linux x64, no live model
provider. No test suite, coverage, golden test, check chain or benchmark script
was run.

## Design docs read

Only non-test files directly under `lat.md/`, plus the root `README.md`:

- `lat.md/information-programs.md` (full; focus on `#Insurance`,
  `#Insolvency and support`, `#Programs`)
- `lat.md/events-markets.md` (full; focus on `#Event magnitude and breadth`,
  `#Events`)
- `lat.md/crops.md` (full; focus on `#Planting timing and weather losses`,
  `#Crop development`, `#Yield and harvest`)
- `lat.md/scoring.md` (full; focus on `#Failure attribution`)
- `lat.md/simulation.md` (only `#Phase clock`, `#Determinism`,
  `#Absolute day and horizons`)
- `README.md`

No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/` document was
read.

## Verified

- **Damage once (path 1):** hail is folded into `physicalQuality` in
  `agronomy.ts:1769-1853` and passed through `advanceFieldCrop`
  (`:1996-2056`); frost/heat come from the shared kill verdict
  (`crop-kill-gates.ts:140-269`); the daily product closes at Night
  (`phenology.ts:700-820`). Claim tools (`report_crop_loss`,
  `claim_disaster_aid`, `apply_grant`, `insuranceSettlementNight`,
  `appeal_insurance_denial`) mutate policy/program/ledger/notice state only.
- **Recovery ceiling (path 2):**
  - `disasterRecoveryKey` is farm-scoped per event/year
    (`disaster-aid.ts:178-184`);
  - aid is refused at the ceiling and clamped near it
    (`disaster-aid.ts:491-524`);
  - settled indemnity is counted at aid time
    (`disaster-aid.ts:186-234`);
  - insurance settlement is clamped to the remaining room
    (`insurance-night.ts:141-175`, `:389-416`).
  - Runtime: same-event probe settled 120,000c with no aid, 20,000c with
    100,000c aid and 0c (blocked) with aid at the 120,000c cap.
  - Runtime: cross-event probe (claim loss day 50, aid event day 100, 40-acre
    filing) combined 3,140,000c against a 480,000c cap.
  - Runtime: two blocked policies produced duplicate notice ids and the state
    invariant gate threw.
- **Aid documents (path 3):** `evaluateDisasterAid` returned `NO_FILING`,
  `LATE_NOTICE`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_ACRES`,
  `UNLINKED_EVENT`, `FUNDS_EXHAUSTED`, `RECOVERY_CAP_EXCEEDED` and `OK` in the
  probe matrix. The filing tool validates the event day, acre cap and the
  closed document set (`logistics.ts:2170-2255`).
- **Event loss bound (path 4):** `eventLossCents` is a pure function bounded by
  `min(2, compoundFactor)` and `min(1, eventMagnitude)`; probe maxima were
  150,000c (hail, compound 2) and 200,000c (heat dome, compound 99) on 100,000c
  exposure.
- **Response advisory (path 5):** `scoreEventResponse` is pure and its only
  caller returns it as data (`emergency-response.ts:89-109`); incident actions
  post costs and Night losses are once-keyed (`emergency-response.ts:443-572`,
  `:622-734`).

## Not verified

- No end-to-end 365-day play or scored run was executed; no fixed-seed
  hail+flood campaign was driven to harvest/aid/insurance settlement through the
  CLI. The engine-level probes above used the real seed-1 opening state with
  synthetic clock/event/policy/filing fields.
- No paired harvest probe for the grid `qDay` overlap (I2); it remains an open
  question from source.
- `appeal_insurance_denial` reachability (L4) was reasoned from the settlement
  timing and the year-scoped lookup, not exercised through a real run.
- Multi-year behaviour was not exercised.

## Commands used

Play CLI probes (small, fixed seed, `--max-tool-names 3`):

```sh
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 3 \
  --commands '["brief","call {\"name\":\"get_observation\",\"args\":{}}","quit"]'

# eventId staging: cash stayed 10,000,000c
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 3 \
  --commands '["call {\"name\":\"arm_disaster_campaign\",\"args\":{\"eventId\":\"hail\",\"startDay\":2}}","brief","quit"]'

# campaign staging: cash fell to 9,750,000c (250,000c retainer)
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 3 \
  --commands '["call {\"name\":\"arm_disaster_campaign\",\"args\":{\"campaignId\":\"derecho_recovery\",\"startDay\":2}}","brief","quit"]'
```

Scratch Bun scripts under `/tmp/opencode` (pure engine imports on the real
seed-1 opening state; no providers, no test runner):

```sh
bun /tmp/opencode/probe-disaster.ts          # aid cap/rejections, event loss bounds, response matrix
bun /tmp/opencode/probe-insurance-cap.ts     # settlement capped by aid (same event day)
bun /tmp/opencode/probe-cross-event-stack.ts # aid + indemnity, mismatched loss days (10-acre filing)
bun /tmp/opencode/probe-cross-event-stack-40.ts # same, 40-acre filing: 3,140,000c vs 480,000c cap
bun /tmp/opencode/probe-duplicate-notice.ts  # two blocked policies -> duplicate notice ids
bun /tmp/opencode/probe-prereq.ts            # cancelled policy passes the insurance prerequisite
bun /tmp/opencode/probe-opening.ts           # seed-1 opening: no policies, F-001 40 acres, 2 zones, gridRef
```

## Files written

Only
`prompt_results/testing-readiness/disaster-double-recovery-farmer/*.md`
(this folder) and scratch files in `/tmp/opencode`. No source, test, catalog,
configuration or `lat.md` file was modified.
