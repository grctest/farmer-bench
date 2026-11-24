# Findings and fixes — certified-organic + ecosystem-services farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. A light seed-1 probe checked tool registration (`close_program_documents: true`) and three read tools; full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed**; no probe result is fabricated. v3 IDs are retained; **status is v4 status**.

Severity: **Critical** = strategy cannot work in a scored season; **High** = core mechanic pays nothing/cannot fire/misleads; **Medium** = timing/evidence/observability friction; **Low** = hygiene. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.

---

## CE-6 — High — still-open — No automatic operations-log entries from dispatcher work orders

**Evidence.** `src/farmbench/engine/commands.ts:1` still reads `// @intentional-unwired: command helpers are a public CLI surface, not engine tick systems` and `executeCommand` is defined at `:56`; no caller from `invokeToolCore` or work-order completion. Source-verified, runtime not re-probed.

**Exact fix.** Append a `filedByAgent:false` entry from `appendOperationsLogEntry` (`src/farmbench/engine/operations-log.ts`) on completion of any recordable work order, keeping `filedByAgent:true` for `file_log_entry` only.

## NEW-15 — Medium — still-open — FSA spot check accepts base acres as planted evidence

**Evidence.** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop:773` still returns `{acres: baseAcres, source:'base_acres'}` at `:799`; `postFsaArcPlc` at `:1028-1046` feeds those acres to `acreageSpotCheck` with no source requirement (the notice message now reports `evidence.source`, an observability improvement). The parallel read module `src/farmbench/engine/fsa.ts:76-105` also exposes `plantedSource` but does not reject `base_acres`. Source-verified, runtime not re-probed.

**Exact fix.** Require `source:'standing'|'field_history'` for the spot check; use base acres only for payment sizing; add `NO_PLANTED_EVIDENCE` to `AcreageSpotCheckCode` and emit a notice.

## CE-9 — Medium — PARTIAL — Compliance deadline projection incomplete

**Evidence.** `get_upcoming_obligations` now publishes `fsa_election` with the engine deadline (`src/farmbench/tools/registry/finance.ts:120`). But `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:309-518`) covers contracts, insurance, certification expiry/reinstatement, leases, filings, payroll, safety and power — not FSA payment/acreage, CRP day 200, ecosystem contract end, or transition completion. Source-verified, runtime not re-probed.

**Exact fix.** Project these terms from the published engine constants with `enablingTool` fields (e.g. `apply_grant`, `settle_ecosystem_credits`).

## CE-8 — Medium — PARTIAL — Premium gating fixed at engine; agent signal still dropped

**Evidence.** FIXED part: `src/farmbench/engine/certifications.ts#resolveCertificationSale:432` now calls `certificationPremiumPct(...,{requireRecords:true})` (`:464-470`) and returns `recordsIncompleteApplicationIds` / `suspendedApplicationIds`. Remaining: the sale tools forward only `certificationFraudCaught` and the premium (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:623`; `market-channels.ts:660`). Source-verified, runtime not re-probed.

**Exact fix.** Forward `recordsIncompleteApplicationIds` and `suspendedApplicationIds` into the sale result `data` so the agent learns why no premium was paid.

## CE-12 — Low — still-open — Nightly certification-audit hook unwired

**Evidence.** `src/farmbench/engine/certifications.ts#auditCertificationsNight:262` has exactly one match (its definition) across `src/`; no night-system caller. Source-verified, runtime not re-probed.

**Exact fix.** Call `auditCertificationsNight` from the settlement sweep (e.g. `src/farmbench/engine/finance/lending-night.ts`), passing catalog definitions and `recordViolation`.

## NEW-16 — Low — still-open — Clawback liability invisible in status read

**Evidence.** `src/farmbench/tools/registry/advanced-systems.ts#get_ecosystem_markets` exposes `navCents` (`:191-201`) only; `ecosystemPermanenceClawback` (`src/farmbench/engine/ecosystem-markets.ts`) is not projected into the read. Source-verified, runtime not re-probed.

**Exact fix.** Add `pendingClawbackCents` per record derived from `ecosystemPermanenceClawback` with current `yearsHeld`.

---

## CE-4 — High — FIXED — Ecosystem credits: one-year, evidence-mandatory, state-backed

**Current evidence.** The live verify tool calls `verifyEcosystemCreditsFromState` (`src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool:1410,1444`), which requires valid evidence, checks field practice eligibility and calls `verifyEcosystemCreditsForYear` — issuing exactly **one** year via `ecosystemCreditUnits(...,1,...)` (`src/farmbench/engine/ecosystem-markets.ts:296-325,332-382`). The old multi-year `verifyEcosystemCredits` helper remains but is no longer the live path. Clawback (`cancel_ecosystem_enrollment`) and Night expiry (`expireEcosystemRecordsForState`) were already wired. Source-verified, runtime not re-probed.

## NEW-17 — High — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. **Caveat:** seed 1 remains unprofitable, no compliance/credit-specific band exists, and the v3 -4,495,640¢ compliance-only figure was not re-probed.

## Other preserved FIXED paths

CE-1 (`organic_transitional`, 0 yr / 9%, `src/farmbench/engine/certifications.ts:18-33`); CE-2/NEW-15 partial (`fsaPlantedAcresForCrop`, `programs.ts:773`); CE-3 (`fsaEligibility`/`programStackingAllowed`, `programs.ts:46-91`); CE-5 (`evaluateExtendedProgram`, `programs.ts`); CE-7 (`DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts`); CE-10 (`FSA_ENROLMENT_DEADLINE_DAY` used in `registry/programs.ts:21,539`); CE-11 (`readOnly:true` on both reads); CE-13 (cost-share disclosure); CE-14 (`RATES_PENDING`); CE-V (fallback schema keys).

---

## v3 findings now closed by applied fixes

- **CE-4** — state-backed one-year evidence-mandatory verification is the live path.
- **CE-8** — premium deterministically record-gated at the engine (residual: agent signal only).
- **NEW-17** — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no compliance-specific band.
- Program-document closure (`close_program_documents` registered — probe confirmed) supports CE-9 tooling.

## Recommended fix order

1. CE-6 (automatic operations-log entries) — the standing integrity gap.
2. NEW-15 (planted-evidence gate) — prevents payment on unplanted acres.
3. CE-9/CE-8/CE-12/NEW-16 — observability and integrity polish.
4. Preserve all FIXED paths and their regression tests.
