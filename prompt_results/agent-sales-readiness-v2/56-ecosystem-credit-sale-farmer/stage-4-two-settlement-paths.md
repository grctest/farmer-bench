# Stage 4 — Two paths (manual vs auto settlement)

The agent must compare the manual sale tool with nightly auto-settlement and confirm a credit is neither paid twice nor left unpaid. **Both paths are live, engine-priced and guarded by the same `note` marker; the remaining blocker is reaching an in-season contract through the public schema.**

## What works

- **Manual:** `settle_ecosystem_credits` posts cash and sets `note: 'credits settled'` (`src/farmbench/tools/registry/advanced-systems.ts:1503-1539`). [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]]
- **Auto path A (finance lifecycle):** `financialLifecyclesNight` (`src/farmbench/engine/finance-system.ts:113`) → `advanceFinancialLifecycles`; for an expired verified record with programs available it pays `ecosystemCreditPaymentCents` to cash, records `settledEcosystemIds` and sets `note: 'credits settled'` (`src/farmbench/engine/financial-lifecycle.ts:237-289`).
- **Auto path B (compliance sweep):** `settlementSweepsNight` (`finance-system.ts:137`) → `sweepComplianceFilings` (`src/farmbench/engine/finance/lending-night.ts:89-100`) → `expireEcosystemRecordsForState` (`src/farmbench/engine/compliance.ts:250`) → pays from the stored `settlementQuoteCents` and sets the same note (`ecosystem-markets.ts:471-548`).
- **Programs are supplied in `standard`:** `catalogSystemOptions` returns `ecosystemPrograms` for every ruleset (`src/farmbench/engine/systems.ts:87-92`), and `finance-system.ts:100-107` forwards them, so the `program !== undefined` gate at `financial-lifecycle.ts:248-251` can pass in a normal leaderboard run. [[lat.md/simulation#Simulation core#Tick ordering]]
- **No double payment:** path A sets status `expired` + note before path B runs (`:113` before `:137`), so path B's `newlyExpired` filter (`ecosystem-markets.ts:478-481`) sees no status change; a manually settled record is skipped by both (`advanced-systems.ts:1489`; `financial-lifecycle.ts:244-247`; `ecosystem-markets.ts:488-493`).

## What is broken or missing for an AI agent

- **F-01 — the in-season contract cannot be opened through the provider-facing tool schema.** `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` and `ecosystemShortTermProgram` (`ecosystem-markets.ts:18,50-57`) are applied only by `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts:699,731-749`), but that tool has no entry in `src/farmbench/tools/input-schema-fallbacks.json`, and the committed `docs/reference/tools/programs-2.json` uses `additionalProperties:false` while omitting `programId` and `practice`. The legacy `enroll_ecosystem_market` (`advanced-systems.ts:1270-1397`) uses catalog `contract_years` of 5/3/5 (`src/farmbench/catalog/data/ecosystem-markets/programs.json:10,28,46`), so its records cannot reach term inside 365 days. An agent restricted to advertised schemas therefore has no usable auto-settlement path.
- **F-01 — two near-duplicate enrollment tools disagree on terms.** Both share the `ecosystem_markets` domain/state seam but only one is season-settleable; neither observation nor opportunity naming distinguishes them. [[lat.md/tool-domains#Tool domains#Registry groups]]
- **F-06 — no artifact compares the two paths.** The committed scenario calls only the manual tool (`scripted.ts:1177-1197`); no seeded run asserts `settledEcosystemIds`, exactly one payment per record, or a cash delta from auto settlement.

## How to fix

1. Add a narrow schema entry plus `REQUIRED_TOOL_ARGS` alternatives for `enroll_ecosystem_market_season` so `programId`, `practice`, `fieldId`, `cropId`, `acres` and `loggedActions` are expressible, and surface it as the default enrollment opportunity.
2. Either retire the multi-year enrollment tool from the agent surface or label both tools with their settlement horizon in the description and observation.
3. Add a two-arm fixed-seed driver (manual vs auto) that asserts one payment per credit id, identical engine quotes, and a non-zero cash delta in both arms; commit the deltas to the baseline artifact.

## Evidence

Source-verified: `advanced-systems.ts:1270-1397,1469-1548`; `programs.ts:683-812`; `ecosystem-markets.ts:18,50-57,471-548`; `financial-lifecycle.ts:237-289`; `finance-system.ts:100-113,137`; `lending-night.ts:89-100`; `compliance.ts:250`; `systems.ts:87-92`; `programs.json:10,28,46`; `docs/reference/tools/programs-2.json`. [[lat.md/simulation#Simulation core#Tick ordering]] No fixed-seed probe result is available (F-09).
