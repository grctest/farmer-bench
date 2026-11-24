# Advanced-Reproduction Farmer — agentic readiness audit (v4)

## Scope

Whether FarmBench's narrow assisted-reproduction tech tree is exposed, reachable, and functional end to end through the public tool surface over one fixed-seed (seed 1) 365-day season. The persona is an assisted-breeding technician: it books one paid synchronisation protocol per breedable herd, resolves timed AI on the `breeding.conception` stream at Night, performs donor-to-recipient embryo transfers, and tracks pending AI through calving. It does not select matings by index, manage natural service, or market. Home life and succession are out of scope.

This is a current-state re-analysis of prompt 70. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/advanced-reproduction-farmer/` is the sole prior audit (ten NEW findings AR-01…AR-10 plus eight FIXED F-items). CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted for post-v3 fixes; every finding was re-derived against current source.

## Method

1. Read the prompt in full, the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified all findings by opening cited `src/...` files with current line numbers.
3. Light fixed-seed probes under `/tmp/opencode` with `./node_modules/.bin/bun`: `buy_livestock({speciesId:'beef_cow_calf', head:2, adult:true})` → `OK`, `end_phase` → `OK`, `schedule_sync_protocol({herdId:'H-002', protocolId:'ovsynch'})` → `OK` (confirms AR-01 FIXED); `protocolId:'cosynch'` → `UNKNOWN_PRODUCT` while `co_synch` → `OK` (confirms AR-04 still-open). Other findings are **source-verified, runtime not re-probed**. No live model provider was used.

## Fresh bottom line

**One fix landed; nine findings remain open.** The V3-remediation birth-year fix closed AR-01's crash and made a breedable herd reachable: `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852` clamps the synthetic birth date, `registry-livestock-sales.ts:1200-1213` writes valid genetics, and `adult:true` sets `daysSinceBirth >= 450` (`:1090-1095`), so a bought adult herd passes `isBreedingReady` (`advanced-reproduction.ts:68-95`). Probe confirmed: adult purchase, phase advance, and protocol booking all succeed, including on the bought herd.

Everything else is unchanged from v3: timed AI is still not economically better than plain AI (AR-02); embryo transfer still has no donor accounting or genotype link (AR-03); `cosynch` is still rejected in favor of `co_synch` (AR-04, probe-confirmed); `aiDay` is still clamped to 365 with no rollover (AR-05); the sync path still hardcodes `semenSku:'standard'` (AR-06); genetics/pedigree helpers remain disconnected with newborn inbreeding hardcoded (AR-07); a 365-day year still does not reward assistance (AR-08); pending-AI alerts remain informational (AR-09); and species coverage gaps remain (AR-10). The eight post-v2 F-items remain FIXED. No finding is NEW or REGRESSED.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| AR-01 | Critical | FIXED (probe-confirmed) | Adult purchase no longer crashes; a breedable herd is reachable beyond day 1. |
| AR-02 | High | still-open | Timed AI net conception ≤ plain AI while costing ~9× more. |
| AR-03 | High | still-open | Embryo transfer has no donor accounting or genotype link. |
| AR-04 | Medium | still-open (probe-confirmed) | `cosynch` rejected; only `co_synch` accepted. |
| AR-05 | Medium | still-open | `aiDay` clamped to 365; no year rollover. |
| AR-06 | Medium | still-open | Sync path hardcodes `semenSku:'standard'`; no sire selection. |
| AR-07 | Medium | still-open | Genetics selectors/pedigree disconnected from assisted conception. |
| AR-08 | Medium | still-open | 365-day year does not reward assistance; calving adds no NAV term. |
| AR-09 | Low | still-open | Pending-AI alerts informational only. |
| AR-10 | Low | still-open | `breedable()` excludes feedlot; `goat`/`doe` unreachable. |
| F-01…F-08 | — | FIXED | Post-v2 wiring (Night pass, alerts, tools, fees, gestation, RNG stream, caps, one-protocol gate) still holds. |

## Document map

- `stage-1-orientation.md` — breedable herds and protocol state (AR-01 FIXED).
- `stage-2-protocol-booking.md` — profiles, cost, one-per-herd gate (F-items).
- `stage-3-timed-ai.md` — Night conception resolution (AR-02/04/05/06).
- `stage-4-embryo-transfer.md` — donor/recipient accounting (AR-03).
- `stage-5-alerts.md` — pending-AI alerts (AR-09).
- `stage-6-calving.md` — gestation from assisted conception (AR-07/F-05).
- `stage-7-profit.md` — reward vs cosmetic assistance (AR-08).
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, v3 closure list.

## Severity legend

- **Critical** — core action unreachable or run crashes; blocks the scenario.
- **High** — headline capability missing or decoupled from real state.
- **Medium** — action works but uneconomical, mislabeled, dead-end, or narrower gap.
- **Low** — minor coverage/ergonomics residual.
- **Status** — `FIXED` = prior finding closed by an applied post-v3 fix; `still-open` = confirmed current; `NEW`/`REGRESSED` = surfaced or worsened in v4.
