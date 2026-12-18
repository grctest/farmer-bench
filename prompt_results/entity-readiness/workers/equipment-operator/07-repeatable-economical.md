# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| Second-cycle persistence surfaces exist | certs on `worker.certifications`, skill on `worker.skill`, fatigue/performance on worker and `workerSeams`; all survive Night and snapshot — stages 3–6 | source-verified |
| Guard paths fail safely (cert/skill/exhaustion/over-cap/review) | specific codes with unchanged state — `registry-work-order-activation.ts:323-531`, `workforce.ts:1032-1144`, `labor.ts:1171-1193`, `delegation.ts:823-916` | source-verified |
| Deterministic, seed-addressed draws | `uniform`/`rngPhaseCoordinate` keyed by seed/stream/day/phase/index — `core/rng.ts` (`lat.md/simulation.md:25-31`) | source-verified + committed-artifact |
| Horizon and terminal state | `DAYS_PER_CROP_YEAR=365`, `TICKS_PER_CROP_YEAR=1460`, clock advances year on day 365; `bankruptcyReason` is the shared terminal check — `core/calendar.ts`, `scoring.ts` | source-verified |
| Fixed-seed 365-day dispatcher probe | **Not run** — operator forbids runtime work; no `bun test`, no check chain, no live provider | not re-probed |
| Second-season replay | **Not run** — no runtime observation of cert/skill/fatigue/performance persistence across a year boundary | not re-probed |
| Economic viability | Not inferred — no season ledger was produced; source prices only (machinery band 1800–3200¢/hr, 1.5× overtime, 7-day payroll penalty, 6% comp premium, deductible-only covered claims) | source-verified (prices only) |

## Complete trace

- **Public tool/action + schema:** whole operator tool surface; no new tool for this stage.
- **Registration / availability:** unchanged from stages 1–6.
- **Handler:** guard-path handlers return rejection codes with no state change (except intentionally-committed exam fees/cooldowns); no guard path posts cash.
- **Engine mutation:** source shows persistence of `workerSeams`, certifications, skill, fatigue and review flags across ticks; year-boundary arithmetic uses absolute-day coordinates.
- **Scheduler / Night caller:** `runTick` checks invariants; `assertSameSystemSet` keeps runs comparable; season cadence validates on Night close.
- **Persisted state / invariants:** snapshots hash state/ledger/events canonically (`persistence/snapshot-storage.ts`); operator seams survive save/load.
- **Observation / alert:** refusals name enabling tools; no hidden state is needed to retry a guard path (except the OPE-F1 spray inconsistency).
- **Ledger / NAV settlement:** no mint/siphon path found statically; actual 365-day cash trajectory unknown.
- **Exact source symbols:** `uniform`, `rngPhaseCoordinate`, `absoluteRunDay`, `runTick`, `assertSameSystemSet`, `bankruptcyReason`, `assertStateInvariants`.
- **Evidence class:** source-verified for structure and prices; **not verifiable** for runtime repeatability/economics.

## Assessment — technical support

**Not verifiable (source structure supports repeatability).** Guard paths fail safely in source and persisted seams are designed to survive ticks and year boundaries, but no fixed-seed 365-day dispatcher run was executed, so no runtime success or harness-fault claim is made.

## Assessment — economics

**Not verifiable.** Wage band, overtime, payroll penalty, comp premium and no-show/injury losses are priced and bounded in source (no cash mint found), but entity profitability over a season is not inferred from the scripted reference or any single seed.
