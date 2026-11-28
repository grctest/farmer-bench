# Findings and fixes — The ecosystem-credit-sale farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — Sales observation publishes zero payment terms and zero evidence (High)

**Label: runtime-probed + source-verified.** Seed-1 verified record holds `creditsIssued:0.35` and `settlementQuoteCents:630`, while `get_observation.sales.ecosystem.records[0]` reports `settlementQuoteCents:0` and `evidenceLogged:0`. `src/farmbench/engine/observe-views.ts:1081-1082` writes the literal zeros despite `src/farmbench/engine/observe.ts:1579-1590` declaring the fields.

**Fix:** Populate both fields from the record quote and the count of filed `operationsLog` evidence entries for that field/practice; add an observation assertion test.

### F-02 — Two settlement posting authorities deduped only by a mutable note string (Medium)

**Label: source-verified + runtime-probed.** Manual path `src/farmbench/tools/registry/advanced-systems.ts:1627-1651` and auto path `src/farmbench/engine/financial-lifecycle.ts:253-293` both call `ecosystemCreditPaymentCents` and post cash; dedup is `(record.note ?? "") === "credits settled"` with no persisted `settlementId`. Runtime manual settlement set that note and echoed no unique id.

**Fix:** Add a persisted `settlementId`/`settledYearIndex` to the record and route both paths through one settlement authority that checks it.

### F-03 — Committed lens evidence is a proxy shared with the biogas lens (Medium)

**Label: committed-artifact + source-verified.** Committed lenses 55 and 56 share `deltaCents:60000`, `seed:"3"`, hash `272f82...`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1400-1407` injects the same traceability value for both.

**Fix:** Add a lens-specific lane that enrolls, verifies, settles, claws back and expires a catalog program record and asserts the cash/fines/NAV deltas.

### F-04 — Prompt premise "no scored NAV bucket" is stale (Info)

**Label: runtime-probed + source-verified.** `get_nav_breakdown.components.ecosystemCredits = 280` before settlement (forced-sale haircut on 630c) and reconciles; `src/farmbench/engine/scoring.ts:150-165` consumes verified-unsettled records.

**Fix:** Correct the audit prompt; keep F-01 as the real orientation gap.

## NOW-FIXED since the prior sweep

- Prior F-04 frame "no scored NAV bucket" — **resolved as stale**: a scored bucket exists and was runtime-probed (Info F-04).
- Prior "manual and auto paths may neither post cash" — **resolved**: both post cash; the remaining gap is dual authority and note-string dedup (F-02).
- Prior F-04 "no runtime probe" — **resolved**: enroll/verify/settle/cancel were all runtime-probed on seed 1.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
