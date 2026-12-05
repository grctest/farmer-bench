# 92 — Findings and fixes (ranked)

All **source-verified**; runtime not re-probed; regressions proposed only.

## Resolved since the dated audit (verified, do not re-open)

- **AUD-01 / FF-03 / FF-04 / AUD-03 / HI-04**: flower crops, units, channels, cooler gate, standing block, transplant crops all present (README lists symbols).
- **AUD-02**: prompt note still lists it open, but current source has both flower heat rules and the maturity-group branch (see stage 03). Treat as resolved; amend the prompt note rather than the code.

## Medium

### F92-01 — Cooler refusals name the wrong enabling tool (`hold_flowers`)
- Evidence: `flowerCoolingGate` payloads `enablingTool:'hold_flowers'` (`infrastructure-assets.ts:424,442`); harvest queue notice (`crop-completion.ts:1428`); sell_direct refusal (`market-channels.ts:692`); `hold_flowers` refusal itself (`storage.ts:1262`). The enabling action is building/repairing a cooler: `build_structure flower_cooler` (`structures.ts:330-377`). Alert text even says `hold_produce` while id resolves `hold_flowers` (`observe-alerts.ts:2286-2287`).
- Fix: set `enablingTool:'build_structure'` (with `structureKind:'flower_cooler'` hint) in `flowerCoolingGate` data and all three callers; align alert message text.
- Regression (+): no-cooler farm gets `COOLING_REQUIRED` with `enablingTool=build_structure`; building then completes the queued cut. (−): failed cooler ⇒ same hint + repair path; never a self-referential `hold_flowers` hint.

### F92-02 — No orientation signal that a cooler is required before first cut
- Evidence: `flowerCoolerAlerts` iterates existing structures only (`observe-alerts.ts:2279`); opening farm has no cooler (template publishes shape "without changing the opening farm", `lat.md/flowers.md:43`); first signal is the queued harvest (stage 04) after seed spend.
- Fix: in `flowerCoolerAlerts` (or field-status flower view), when a flower stand/lot exists or crop guide is queried and no serviceable cooler exists, emit a `COOLING_REQUIRED` pre-plant alert with `build_structure` hint.
- Regression (+): plant cut_flowers with no cooler ⇒ alert visible in `get_observation` before harvest booking. (−): with serviceable cooler ⇒ no such alert.

### F92-03 — Cooler parity across outlets and lot types
- Evidence: whole-field harvest + hold + sell_direct require a serviceable cooler; zoned commit (`crop-zone-commit.ts:343-488`) mints bunch lots with no cooler gate and no TempC stamp; `settle_specialty_contract` traced handler has no cooler-exists check; fresh whole-field lots lack `storageStructureId` (`crop-completion.ts:1491-1505`) so Night decay infers cooler mode from stamped temp even if the cooler later fails (`crop-quality.ts:1253-1277`).
- Fix: single gate helper at mint (both paths) stamping `storageStructureId`; specialty settlement checks `flowerLotHoldingFailed` like demand settlement (`flower-enterprise.ts:312`).
- Regression (+): zoned cut without cooler queues like whole-field; specialty sale of failed-holding lot downgrades/refuses. (−): with cooler, all outlets settle identically.

### F92-04 — Zoned cuts skip per-cut flower labour posting
- Evidence: zoned commit excerpt (`crop-zone-commit.ts:343-488`) contains no `postFlowerCutLabour` call, unlike whole-field (`crop-completion.ts:1474-1580`); zoned lots therefore mint with no cut labour in `flowerCutLabour` postings.
- Fix: call `postFlowerCutLabour` (or the owner-fallback cash posting) in zoned flower commit with cut number from `flowerCycle`.
- Regression (+): zoned cut posts labour once per crop/year/cut. (−): replayed commit does not double-post (posting key guard `labor.ts:238-240`).

### F92-05 (FF-05 still open) — No flower NAV line; enterprise budget excludes owner labour
- Evidence: `NavBreakdown` buckets (`scoring.ts:631-759`) have no flower line; budget labour = employed postings only (`flower-enterprise.ts:600-609`) while owner fallback posts cash labour outside postings (`crop-completion.ts:1560-1580`).
- Fix: add a `flower` sub-bucket disclosure in NAV breakdown (bunch-lot value + cooler reserved/unreserved split, summed once) or explicitly label generic inventory; include fallback labour in `flowerEnterpriseBudget` by also summing `Flower cut labour (<order>)` ledger postings.
- Regression (+): owner-cut farm budget margin equals ledger-derived margin. (−): employed-cut farm unchanged (no double count).

## Low

### F92-06 — Annual stand can cut again next year via counter reset
- Evidence: `flowerCutCycleForYear` year rollover (`phenology.ts:311-323`); catalog `stand_life_years:1`.
- Fix: expire annual flower stands at year boundary (clear or require replant) unless a perennial plan is published.
- Regression (+): uncut stand does not mint next-June lots. (−): normally completed stand unchanged.

### F92-07 — `build_structure` description omits `flower_cooler`
- Evidence: description lists barn/shed/bin only (`structures.ts:312`) though enum includes `flower_cooler` (`319`).
- Fix: update description text. Regression (+): schema description mentions flower_cooler. (−): other kinds unchanged.

### F92-08 — Three different capacity numbers for one bunches flow
- Evidence: cooler 2,400 bunches held (`structures.ts` spec), florist_direct 2,400/day, demand settlement 120–480/crop/year (`flower-enterprise.ts:24-25`), grading bench 300 kg/day (`postharvest.ts:86`).
- Fix: publish all four in `get_flower_enterprise_budget` observation with units (partially done: headroom fields) and name the binding constraint per tool result already returned (`remainingCapacity`, `headroomBunches`).
- Regression (+): agent can determine binding cap from one read. (−): numbers themselves unchanged.
