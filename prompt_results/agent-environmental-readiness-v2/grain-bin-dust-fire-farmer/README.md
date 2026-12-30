# Prompt: The grain-bin dust-fire farmer

Audit report for `prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-28.
No live model provider was called; all runtime evidence uses `--seed 1` through
`createRun` → `createSession` → `invokeTool`.

## Verdict

**Ready** — the dust-fire and mycotoxin loss path is live and settles, the wet-grain remedy
works on real wet lots, and every bin-entry refusal (confined-space, dust-load and oxygen)
is enforced on both entry surfaces and logged. All nine findings are implemented and verified.

- Technical support: every cited anchor resolves against current `src/` and matches the
  `lat.md` docs. `binDustFireRisk`, `binEntryAllowed`, `recordBinEntry`,
  `mycotoxinRiskIndex`, `wetBinSpoilageBu`, `storageDustLoadPct` and
  `applyStorageExplosion` all have live callers.
- Runtime support: five fixed-seed dispatcher probes (`probes/`) plus
  `tests/unit/grain-bin-dust-fire.test.ts`. Hot/wet grain raises a real score (0 → 44.16 →
  88.32 → 100), an allowed high-risk entry posts a 10% value + 2% bushel loss and
  `smoke_damaged` grade, damp grain really spoils at Night, smoke/sample grade discounts
  really reach cash, and a high-dust bin harnesses 7 seeded night explosions in a 365-day
  scan.
- Implemented fixes:
  1. `clearWetClockIfDry` now omits the wet-clock keys instead of writing explicit
     `undefined`, so `manage_storage action=dry` / `aerate` succeed on real wet lots. The
     intended dry-to-15% policy now matches the no-wet-clock economics (+28,265c over the
     hot bin).
  2. `manage_storage action=enter_bin` refusals return registered `ENTRY_DENIED`, record a
     `binEntries` denial row and a `BIN_ENTRY_DENIED` notice; `STORAGE_ENTRY_REFUSED` is
     registered in `tool-codes.ts`.
  3. Both entry surfaces share `gateAndPerformBinEntry`, so the structure dust-load refusal
     is authoritative for `bin_entry` too.
  4. The observation's `binDustRisk` uses the lot's recorded grain temperature/humidity and
     publishes `lossRisk`, matching `get_bin_safety_status`.
  5. `manage_storage action=probe_bin` is a priced oxygen probe writer for the persisted
     `binEntrySafety.oxygenPct` (low-oxygen entry is reachable).
  6. `dustLoadPct`/`dustAdvisory`/`dustRefusal` are observable in `get_bin_safety_status`
     and `get_observation.infrastructure.structures`; `get_storage_status` publishes
     `binDustFireRiskIndex`.
  7. `nextDaySpoilagePct` is gated on the wet clock and charges the Night window (0 for dry
     lots).
  8. High-risk entry loss is exactly 10% of lot value (the 2% bushel destruction comes out
     of that budget).
  9. `lat.md/environmental-systems.md#Worker safety` documents the two dust/fire loss paths.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher probes; outputs stored in `probes/` | stages 1–7 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — what the agent can see
- [02-risk-score.md](02-risk-score.md) — `binDustFireRisk` sensitivity
- [03-entry-gating.md](03-entry-gating.md) — `binEntryAllowed`, `recordBinEntry`, entry tools
- [04-dust-fire-loss.md](04-dust-fire-loss.md) — thresholds, loss share, ledger, smoke grade
- [05-mycotoxin-and-spoilage.md](05-mycotoxin-and-spoilage.md) — `mycotoxinRiskIndex`, `wetBinSpoilageBu`
- [06-settlement.md](06-settlement.md) — delivered bushels and revenue
- [07-profit.md](07-profit.md) — 365-day fixed-seed profit lens
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchors, probes and evidence map

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation-risk.seed1.ts` | Stage 1–2: observation/storage/bin-safety readouts and risk sensitivity to moisture, temperature, wet hours, humidity | `probes/probe-orientation-risk.seed1.out` |
| `probes/probe-entry-gating.seed1.ts` | Stage 3: no-PPE denial through both surfaces, PPE + observer gates, dust-load refusal, `bin_entry` vs `manage_storage enter_bin` | `probes/probe-entry-gating.seed1.out` |
| `probes/probe-spoilage-mycotoxin.seed1.ts` | Stage 5 + night explosion: 15-night Night pass on wet vs dry lots, wet-clock clearing, 365-day explosion scan | `probes/probe-spoilage-mycotoxin.seed1.out` |
| `probes/probe-settlement.seed1.ts` | Stage 6: `sell_spot` settlement of sound / smoke_damaged / sample / spoiled lots | `probes/probe-settlement.seed1.out` |
| `probes/probe-profit.seed1.ts` | Stage 7: 365-day hot-bin vs dry vs weather-aeration outcomes | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| F-01 | Critical | Drying/aerating a wet lot crashes: `clearWetClockIfDry` writes explicit `undefined`, tripping the canonical-JSON invariant and blocking the core remedy |
| F-02 | Critical | `manage_storage action=enter_bin` refusals return unregistered `STORAGE_ENTRY_REFUSED`, so every confined-space/dust refusal becomes `HARNESS_ERROR` and no entry is logged |
| F-03 | High | `bin_entry` (operations) ignores the structure dust-load gate that `manage_storage enter_bin` enforces, so a refused 63% dust bin can still be entered and lose grain |
| F-04 | Medium | `get_observation.infrastructure.binDustRisk` is scored on day air temperature, not the lot's recorded grain temperature (27.38 vs the real 100 on the same lot) |
| F-05 | Medium | There is no writer for the persisted oxygen probe; `oxygenSource` is always `engine_safe_air_default` and low-oxygen entry is unreachable in play |
| F-06 | Medium | Dust load is not exposed by `get_observation`, `get_storage_status` or `get_bin_safety_status`; an agent sees it only after an advisory notice or `clean_bin` |
| F-07 | Low | `get_storage_status.nextDaySpoilagePct` is 3% for a dry 14% lot as well as a wet one (computed with no moisture gate) |
| F-08 | Low | Bin-entry value loss is 12% of value (10% share + 2% bushels), not the published 10% share |
| F-09 | Info | A 365-day high-dust structure triggers 7 seeded `STORAGE_EXPLOSION` events on seed 1 (days 21, 118, 171, 210, 232, 234, 350); there is no seeded Night dust-fire tied to `binDustFireRisk` |

## Method

- Read `README.md`, `lat.md/environmental-systems.md`, `lat.md/crops.md`,
  `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
  No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was read.
- Verified every cited `src/...#symbol` anchor and `lat.md/...` reference against the current
  tree (`verification.md`).
- Ran five fixed-seed dispatcher probes on seed 1; every stage claim marked `runtime-probed`
  cites a stored output under `probes/`.
- This pass overwrites the earlier static-only baseline report files.

