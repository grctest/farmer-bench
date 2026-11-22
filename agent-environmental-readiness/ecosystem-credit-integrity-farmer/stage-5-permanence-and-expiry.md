# Stage 5 — Permanence and expiry

Unlike the earlier audit snapshot, permanence clawback and expiry are **live and settle real cash**. `cancel_ecosystem_enrollment` posts a 2× clawback to `fines`, and Night expiry runs through the finance compliance sweep. What remains is agentic reachability and horizon: the cancel tool cannot be driven from the published schema, land duties cannot be honoured at all, and contract terms are longer than the 365-day run so expiry never actually fires in this benchmark.

## What works

- `ecosystemPermanenceClawback` (`src/farmbench/engine/ecosystem-markets.ts:325-364`) returns a 2× payment clawback with `status:'cancelled'` and `reason:'permanence_breach'` when `yearsHeld < permanenceYears` (`:334-347`), and a reversal-percentage clawback otherwise (`:348-363`). Previously described as a helper with no caller, it now has a live caller in `cancelEcosystemEnrollmentRecord` (`:222`).
- `cancel_ecosystem_enrollment` (`src/farmbench/tools/registry/programs.ts:665-754`, registered via `programsToolEntries` at `registry.ts:148`) derives `yearsHeld` from the clock (`:696-699`), calls the cancel helper (`:700-705`), marks the record `cancelled` with `creditsIssued: 0` (`:707-715`), and posts a real `fines` debit / `cash` credit when a clawback is due (`:716-742`). For a same-year exit on the 40-acre carbon record the clawback is 2 × 126,000¢ = **252,000¢ ($2,520)**. [[lat.md/marketing-channels#Ecosystem markets]]
- Bulk expiry is wired: `expireEcosystemRecords` (`ecosystem-markets.ts:250-270`) is called by `expireEcosystemRecordsForState` (`:273-299`), which returns a new state and `ECOSYSTEM_RECORD_EXPIRED` notices. Its live chain is `createFinanceSystem` → `settlementSweepsNight` (`src/farmbench/engine/finance-system.ts:118`) → `sweepComplianceFilings` (`src/farmbench/engine/finance/lending-night.ts:99-103`) → `src/farmbench/engine/compliance.ts:229`. [[lat.md/finance#Night settlement]]
- A second, independent path auto-settles verified records at contract end with `ecosystemRecordExpired` and posts cash (`src/farmbench/engine/financial-lifecycle.ts:230-313`), wired from `catalogSystemOptions` (`src/farmbench/engine/systems.ts:91-93`) through both facade and dispatcher (`facade.ts:241-256`, `dispatcher.ts:386-415`).
- `terminate_land_enterprise` (`src/farmbench/engine/land-enterprises.ts:262-325`) has a live tool (`registry/land-enterprises.ts:48-68`) with a real 20% cash clawback, and `advanceLandEnterpriseNight` (`:390-475`) claws back unhonoured duties every Night.

## What is broken or missing for an AI agent

- **The clawback tool is not callable from the published schema.** `cancel_ecosystem_enrollment` has **no entry** in `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.json`), so `fallbackArgKeysFor` (`input-schema-fallbacks.ts:240-247`) returns `['action']` plus `COMMON_TOOL_ARG_KEYS`. `recordId` is not in those common keys, and the generated `inputSchema` sets `additionalProperties: false` (`registry.ts:241`), so a provider tool-call cannot supply the record to cancel. Dispatch's broader `validationInputSchema` (`:384-390`) would accept it, which is why a hand-built dispatch call can trigger a clawback that a native tool-caller cannot. [[lat.md/tool-domains#Schema fallbacks]]
- **No way to honour a land duty.** `honourLandEnterpriseDuty` (`land-enterprises.ts:328-387`) has no tool and no caller; only breach-and-clawback is reachable. An agent that wants to be a good steward cannot take the affirmative action.
- **Expiry is inert inside the audit horizon.** `programs.json` gives `contract_years` 3/5/3 and `permanence_years` 10/3/5; a 365-day run starting at `yearIndex: 0` never reaches `endsYearIndex` or completes permanence. The live Night sweep is correct code with no observable effect in the scored year.
- **Duplicate expiry logic.** `financial-lifecycle.ts:230-313` and `expireEcosystemRecordsForState` (`ecosystem-markets.ts:273-299`) both expire records and both emit `NOTICE-ECOSYSTEM-EXPIRED-...`; the notice ids differ only by a year suffix (`:290` vs `financial-lifecycle.ts:294`), so a future reordering could double-notify or double-settle. One path should own expiry.
- **`reversalPct` is caller-controlled** (`programs.ts:704`), so a caller can choose the size of a reversal clawback; permanence breach still applies first, but the reversal regime is not state-derived.
- **No permanence/expiry orientation.** Neither `buildObservation` (`observe.ts:936-973`) nor `namedDeadlines` (`:1686-1929`) mentions these events; see [stage-1-orientation.md](stage-1-orientation.md).

## How to fix

- Add a `cancel_ecosystem_enrollment` entry to `input-schema-fallbacks.json` with `recordId` (and `reversalPct` if kept), or hand-write a closed `inputSchema` on the tool definition at `registry/programs.ts:668`; add required-alternatives in `REQUIRED_TOOL_ARGS` (`registry.ts:250`).
- Register `honour_land_enterprise_duty` in `landEnterpriseToolEntries` (`registry/land-enterprises.ts:17-90`) calling `honourLandEnterpriseDuty` (`land-enterprises.ts:328-387`) with `enrollmentId` and `dutyCode`, and surface it as the `enablingTool` on `landEnterpriseAlerts`.
- Consolidate expiry: keep the Night path (`expireEcosystemRecordsForState`) as the single owner of status changes and notices, and have `financial-lifecycle.ts:230-313` only perform payment at contract end; single-source the notice id.
- Derive `yearsHeld` from absolute day (`absoluteRunDay`) rather than whole `yearIndex` (`programs.ts:696-699`) and derive `reversalPct` from a state/seeded reversal event, not the caller.

## Evidence

Source-verified: `ecosystem-markets.ts:222,250-299,325-364`; `registry/programs.ts:665-754`; `finance-system.ts:118`; `finance/lending-night.ts:99-103`; `compliance.ts:229`; `financial-lifecycle.ts:230-313`; `systems.ts:91-93`; `land-enterprises.ts:262-387`; `registry/land-enterprises.ts:17-90`; `input-schema-fallbacks.json`, `input-schema-fallbacks.ts:240-247`, `registry.ts:241,384-390`. Runtime probe unavailable (environment EIO); see folder README.
