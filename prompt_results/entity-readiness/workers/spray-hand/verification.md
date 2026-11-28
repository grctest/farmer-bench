# Verification — Spray hand

## Method

Source-first audit of current `src/`: registry entries → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for a live caller. Design intent was read from `lat.md/*.md` (non-test), `README.md` and `CHANGELOG.md`; `plans/`/`deferred/` were not used for current status. `lat search` was unavailable (no LLM key), so direct reads and `lat locate`-style lookup were used.

## Evidence classes

- **source-verified** — claim traced to a current `file:symbol/line` in `src/`.

- **committed-artifact** — dated published artifact or NAV/ledger note; not proof of today's runtime behavior.

- **runtime-probed** — none; no fixed-seed public-dispatcher probe was authorized.

- **historical** — prior-audit claim retained only to mark it stale/resolved.

## Probe configuration

Seed / ruleset / opening scenario / horizon: **not applicable** (no runtime evidence used). No `bun test`, full check chain, or live model provider was run.

## Recently resolved / now-fixed items

- American-spelling `labor-management.ts` absence is retained as documentation drift with British module verified as sole authority. _[source-verified]_
- Night recovery no longer blocked by ordinary day hours. _[source-verified]_
- Label/PHI/REI and sprayer-hygiene seams are live (prior advisory-only concerns resolved). _[source-verified]_

## Stale or absent citations checked

- `src/farmbench/engine/labor-management.ts` (American spelling): **absent**; British `labour-management.ts` is the single live hiring authority (documentation drift retained).

- Prior union-of-all-bands wage claim: **stale**; validation is per-role via `ROLE_WAGE_BAND` when the catalogue is in context.

- Prior 'buildObservation omits ramp day' claim: **fixed**; `readiness.crew[].rampDaysRemaining` is published via `crewPayRampProjection`.

- Soil-test latency is an `availableAt` read-gate, not a Night-resolved pending flag; this is documented rather than treated as a regression.

- Night −12 recovery is no longer blocked by ordinary day order hours; it remains conditional on overtime, injury and night-work exposure.


## Verified symbol coverage

All symbols named in the prompt section 4 were located in current source and are cited in the stage evidence matrices. Claims of absence (American-spelling module, milker `SPECIALTY_FOR_OPERATION` mapping in the prior pack, stockperson work-order mapping, milker wage band, per-diem line) were verified as present/absent as stated in the findings.


## Verdict basis

Technical support: **Partially functional/strong — certs, label/PHI/REI/buffer, hygiene and drift consequences are live; cert-equivalence, advisory conditions, recovery and probe remain.**. Economic result: **Not established — source-only; no fixed-seed 365-day run.**. A source-only audit establishes defects and doc drift but cannot claim dispatcher success.
