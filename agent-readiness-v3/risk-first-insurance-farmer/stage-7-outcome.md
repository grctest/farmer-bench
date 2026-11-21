# Stage 7 — Outcome

Can a solvent, small-profit season be achieved and verified, with all result codes explained?

## Intended behavior

`lat.md/scoring#Scoring and benchmark#NAV and outcomes` defines `FarmOutcome`, `isBankrupt` and dual-basis NAV as the terminal truth; `lat.md/runner-scripts#Scripted runs and runners#Lifecycle drivers` defines lifecycle drivers, `LIFECYCLE_DRIVERS`, `DRIVER_BANDS` and `driverWithinBand` for canonical behaviour with score bands; `lat.md/runner-scripts#…#Personas and scenarios` defines personas as narrow behaviour probes. The persona's goal is a solvent season with a small profit and all claim/filing codes reachable.

## What works now

- A seed-1 run that enrolls cover, files a crop loss and stays current is solvent: probe outcome `isBankrupt: false`, `bankruptcyReason: null`, and `scoreFarmRun(opening, terminal).outcome === 'completed'`. The score breakdown exposes `profitCents`, `profitable`, `openingBases`, `terminalBases`.
- No arbitrary mint remains, so a solvent outcome cannot be manufactured through claims (RF-1/RF-2/RF-3/RF-4/RF-17 all FIXED and probe-verified).
- `risk_first_insurance` is now a registered `LifecycleDriverId` with a band (`src/farmbench/runner/lifecycle-drivers.ts:44`, `:130-134`, `:259-261`; band `minTerminalNavRatio: 0.3`, `maxTerminalNavRatio: 2`, `basis: 'provisional-interim'`), so a risk-first attempt can be invoked and scored.

## What is broken / still missing now

- The driver is a coverage probe, not a risk loop (RF-7, still-open partial). `runLifecycleDriver` routes `risk_first_insurance` to a phase loop whose only tool call is `get_insurance_status` (`src/farmbench/runner/lifecycle-drivers.ts:655-660`); `src/farmbench/runner/personas.ts#PERSONA_IDS` has no risk persona, and `src/farmbench/runner/scripted.ts` contains no insurance/claim/incident/disaster calls. The band therefore measures a do-nothing-with-status year, not a defensive season.
- Profit is not demonstrated (RF-20, by-design): `docs/reference/scripted-year-baseline.json` seed-1 `profitCents: -5,634,594`, `profitable: false`; seeds 2/3 are also negative. The root `README.md` states the shipped scripted driver is not reliably profitable.
- The provider-facing schema gaps (RF-18/RF-19) mean a schema-driven agent may still be unable to drive `complete_upkeep` / `file_acreage_report` / non-crop evidence through the documented tool surface, even though the dispatcher handlers work.

## Exact fixes

- In `src/farmbench/runner/lifecycle-drivers.ts`, replace the `risk_first_insurance` branch (`:655-660`) with a dedicated script that: enrolls crop and non-crop cover linked to real assets, files an acreage report, reports one timely crop loss, claims prevented planting against an eligible event, opens and fully contains one incident, claims feed disaster aid with filed documents, completes a deferred upkeep item and keeps payables current; add a fixed-seed `DRIVER_BANDS` entry measured from that script.
- Add a `risk-first-insurance` id to `src/farmbench/runner/personas.ts#PERSONA_IDS` / `#PERSONAS` with `require-code-mention` test specs.
- Publish a calibrated risk-first reference baseline and revisit fixed-cost/yield calibration (RF-20); this is external-data work, not a tool-wiring fix.
