# Findings and fixes — the specialty contract farmer (re-run)

Severity is relative to the specialty-settlement lens. Evidence labels: **source-verified**, **runtime-probed** (seed-1 `farmbench play`), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The prior "gate/settlement advisory-only" and EIO findings are resolved or narrowed below.

## Ranked findings (4 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Doc-named `cleanoutComplete` is dead; live gate uses `cleanoutEvidenceStatus` | source-verified: `specialty-contracts.ts:247,1156-1160`; `lat.md/marketing-channels.md:15` |
| F-02 | MEDIUM | IP lots stamped under `specialtyIdentity` vanish from observation opportunities | source-verified: `markets-specialty.ts:184-199` vs `observe-views.ts:943-958` |
| F-03 | MEDIUM | Reference `specialty_ip_malting_sale` never calls a specialty tool | committed-artifact: `scripted.ts:1172-1191` uses `sell_spot` + corn |
| F-04 | LOW | Three specialty tools lack provider schema entries | source-verified: `input-schema-fallbacks.json`, `markets-specialty.ts:396` |

## Detailed fixes

### F-01 (MEDIUM) — Dead advertised cleanout helper
`cleanoutComplete` (`specialty-contracts.ts:247-252`) is referenced only by its definition and public re-exports; `specialtyIdentityGates` calls `cleanoutEvidenceStatus` at `:1156-1160`. **Fix:** route the gate branch through `cleanoutComplete` or delete the helper and correct the `lat.md` link.

### F-02 (MEDIUM) — Stamped IP lots invisible in observation
`withLotIdentity` writes `lot.specialtyIdentity.programmeId` (`markets-specialty.ts:184-199`); `observe-views.ts:943-958` filters/premium-looks-up only `lot.programmeId`. **Fix:** resolve `lot.specialtyIdentity?.programmeId ?? lot.programmeId` in both places.

### F-03 (MEDIUM) — Reference scenario is not a specialty sale
`scripted.ts:1172-1191` calls `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot(corn)`. **Fix:** drive the full specialty tool chain and assert the premium cash delta plus a failed-gate counterfactual.

### F-04 (LOW) — Thin provider schemas
`sign_specialty_contract`, `file_specialty_document`, `record_isolation` have no entries in `input-schema-fallbacks.json`. **Fix:** declare per-tool fallback arg arrays matching the handlers.

## Resolved since the prior sweep

- **Prior F-04 (MEDIUM, "forged-mark probe blocked by EIO") — RESOLVED, runtime-probed.** Seed-1 play works; `settle_specialty_contract` returned `UNKNOWN_LOT / requires a lotId` and `get_specialty_terms` returned 13 programmes. Full forged-mark rejection remains source-verified (stage 7) but is no longer runtime-blocked.
- **Prior F-06 (INFO, "no runtime claim") — RESOLVED** as above; gate codes with `enablingTool` are source-verified at `markets-specialty.ts:693-700,1247-1259,1429-1452`.
- **"Gates/settlement advisory-only" suspicion — RESOLVED, source-verified:** live callers at `specialty-contracts.ts:1380` helper call site, `markets-specialty.ts:703,1181`, `market-system.ts:1167`.

Back to [README](README.md)
