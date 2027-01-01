# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with a
fixed-seed `1` dispatcher probe.

## Source anchors

| Anchor | File | Symbol | Exported | Caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/diversified-enterprises.ts#buildDigester` | yes | yes (line 1331) | yes | `build_digester` tool (`tools/registry/diversification.ts:361`) |
| `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` | yes | yes (line 1467) | yes | `settle_biogas_revenue` tool (line 386) |
| `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` | yes | yes (line 1822) | yes | `apply_digestate` tool (line 420) |
| `src/farmbench/engine/diversified-enterprises.ts#DIVERSIFIED_RESALE_SHARE` | yes | yes (line 295) | yes | `buildDigester` (resale value), `diversifiedDisposalProceedsCents` (line 497) |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes (line 268) | yes | `buildDigester`, `settleBiogasRevenue`, `powerLoadSheddingPolicy` |
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | yes (line 176) | yes | tool registry → dispatcher |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | yes | dispatcher `get_observation` |
| `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` | yes | yes | n/a | dispatcher argument validation |

## Zero-caller checks

Every helper named in the prompt has a live caller: `buildDigester`,
`settleBiogasRevenue`, `applyDigestate`, `DIVERSIFIED_RESALE_SHARE`,
`powerAvailable`, `diversificationToolEntries` and `buildObservation` all
resolve to a public tool or a chain rooted in one. `creditStandalonePowerSurplus`
is documented as advisory-only and belongs to the energy-export path, not this
lens.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md` (Diversified enterprises; Final energy settlement guards) | yes |
| `lat.md/environmental-systems.md#Manure storage and valorization` | yes |
| `lat.md/land-water.md#Farm utilities` | yes |
| `README.md` (root) | yes |

## Runtime verification

Seed `1` probe executed against the public dispatcher; results in
[probe-evidence.md](probe-evidence.md). Blocker: full 1,460-tick loop not run
(~1 hour at ~2.5 s/tick); 8 ticks plus clock positioning to day 365 were used.

---

## Post-implementation verification (2026-12-31)

All commands were run from the repository root.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/biogas-sales-readiness.test.ts` | 9 pass, 0 fail |
| `bun test tests/energy-settlement.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/final-finance-energy.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/enh-energy-lifecycle.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/diversified-enterprises.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/enh-energy-structure-sale.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` | 15 pass, 0 fail (includes F9/F10) |
| `bun test tests/unit/output-feeds-enterprise-fixes.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/p1-settlement-economy.test.ts` | 4 pass, 1 fail (unrelated pre-existing value-added cost assertion) |

### Probe

```sh
bun prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer/probes/probe-biogas-revenue.seed1.fixed.ts
```

Exit 0; output captured in
`probes/probe-biogas-revenue.seed1.fixed.out`. Highlights:

- `orientation.obsPower.available: true` with `seamPresent: false`;
- `orientation.obsDigesterStatus` published before build (herd gate, shortfall,
  revenue, feedstock);
- `profitLeversAt60Head` `{available: false, headShortfall: 40, requiredHead: 100, enablingTool: "buy_livestock"}`;
- `build.navDeltaMatchesAdvertised: true`, `navDeltaCents: -1000000`,
  `annualRevenueCents: 1500000`;
- `settleBeforeDueDay.code: "NOT_DUE"`;
- `settle.netCashCents === settle.cashDelta === 1491750`, `feedstockKg: 5500`,
  `herdManureKgAfter: 5500`, `digestateKg: 2750`;
- `settleReplay.code: "ALREADY_SETTLED"`;
- `digestate.nitrogenKgHaDelta: 13`, `sameDayReplay.code: "ALREADY_APPLIED"`;
- `callerPrice.code: "VALIDATION_ERROR"`, `validSettleAfterRejectedPrice.code: "OK"`.

### Static checks

- `bunx biome check --diagnostic-level=error <all touched files>` — no
  error-level diagnostics.
- `lat check` — runs; reports 283 pre-existing errors across the repository.
  Every wiki link added by this change resolved; the two remaining mentions of
  our scope in the output are pre-existing `tests/unit/r49b-agent3-digestate`
  @lat and an unrelated `market-sale-paths` link.

### Known limitations

- The original probe script `probes/probe-biogas-revenue.seed1.ts` is kept
  unchanged as historical evidence; it predates the `runTick` expected-system
  API and the day-365 settlement gate. The post-fix probe above is the current
  reproduction.
- A full 1,460-tick 365-day loop was still not executed (~1 hour at ~2.5 s/tick).
  The post-fix probe positions the clock for the day-365 settlement and
  explicitly seeds the herd manure pool to represent season accumulation; it
  runs 8 ticks (~15 s) for the persistence check.
