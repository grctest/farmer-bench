# Verification log - ecosystem-credit integrity

Source-only audit. Every claim in this run is traceable to a file and symbol in the workspace;
nothing was executed.

## Constraints honoured

- Workspace: `/workspace/farmer-bench` only.
- No permission requests, no input prompts.
- No full test suite or check chain; no `npm test`/`bun test`/`vitest`/`lat check`.
- No app, dispatcher probe or live model provider was run. All runtime behavior is marked
  **not re-probed**.
- No source, test, catalog, configuration or `lat.md/` file was modified. The only writes are
  in this target folder and the `_rerun/completed.log` line.

## Design docs read

All non-test root `lat.md/*.md` files plus the project `README.md`, with particular attention
to `marketing-channels.md` (Ecosystem markets), `environmental-systems.md`,
`community-welfare.md`, `validity.md`, `tool-domains.md`, `tool-catalog.md`, `scoring.md` and
`finance.md`.

## Source spot-checks (symbol -> file)

| Claim | Verified at |
| --- | --- |
| Flat credit rates by kind | `src/farmbench/engine/ecosystem-markets.ts:40-47` |
| Credit and payment math | `ecosystem-markets.ts:129-149, 762-770` |
| Evidence validity is log-string based | `ecosystem-markets.ts:201-227`; `verification.ts:604-637` |
| Free-text log writer | `src/farmbench/tools/registry/records.ts:24-51` |
| One-year verification dedupe/soil test | `ecosystem-markets.ts:422-494` |
| State-backed verify path | `ecosystem-markets.ts:501-579`; `advanced-systems.ts:2095` |
| Clawback rules | `ecosystem-markets.ts:785-824` |
| Night expiry + auto settle | `ecosystem-markets.ts:667-759`; live caller `compliance.ts:319` |
| NAV bucket and haircut | `scoring.ts:306, 940-941, 1101`; `ecosystem-markets.ts:582-599, 773-782` |
| Status tool NAV double count | `advanced-systems.ts:303, 320-324` |
| Observation literal zeros | `observe-views.ts:1366-1367` |
| Persona lens mismatch | `lifecycle-drivers-environmental.ts:1101-1108, 648-665` |
| Settle schema gap | `input-schema-fallbacks.ts:540-546, 1216+` |
| Scripted ecosystem path | `scripted.ts:1095-1125, 1296-1310` |

## Public tools traced

`get_ecosystem_markets`, `enroll_ecosystem_market`, `enroll_ecosystem_market_season`,
`verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`,
`enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status`,
`get_nav_breakdown`, `get_observation`, `file_log_entry`.

## Not verified

- Any numeric profit, NAV or credit total for a fixed seed - forbidden without a run.
- Whether a paper-only claim is actually cheaper in a played season - reasoned from source,
  not measured.
- Exact dispatcher behavior for Night-phase ecosystem mutations - read from the dispatcher
  contract (`lat.md/tools.md#Dispatcher sessions`), not executed.

## Assessment

The prompt's implementation notes were checked item by item: the new certification/reputation
symbols exist, clawback and expiry callers exist, and rate/accrual, practice-gated season
enrollment and NAV inclusion persist. The remaining caveat about note-marker settlement is
confirmed, and three further integrity gaps were found in evidence binding (ECO-01, ECO-02,
ECO-15).
