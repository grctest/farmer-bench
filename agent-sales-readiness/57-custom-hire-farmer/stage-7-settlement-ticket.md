# Stage 7 — Settlement ticket

The agent calls `record_ancillary_income` and must know whether the engine quote is authoritative and caller-supplied price/units are rejected. **The answer depends entirely on whether an offer has been posted.** With a listed offer, the published rate/units/licence flag win and caller values are ignored (probe: `rateCents:999999, units:999` still produced `grossCents:1000`). With no offer, the handler accepts caller price/units and settles them (probe: `10000 × 10 → grossCents:100000`, capped to 6,000). The committed input schema has no required fields, so nothing in the public tool surface enforces the offer-first sequence.

## What works

- `record_ancillary_income` is exposed as an interactive-phase finance mutation (`finance.ts:1717-1723`, order 59) with a balanced ledger posting to cash, `custom_work`, expense accounts and `losses` (`:1930-2008`), and a deterministic result envelope carrying `grossCents`, `recordedCents`, `costCents`, `netCents`, `liabilityCents`, `cappedCents`, `dominanceTripped`, `phaseCapCents`, `seasonIncomeCents` (`:1913-1928,2057-2073`). [[lat.md/tool-domains#Result codes]]
- The listed-offer branch parses rate/units/licence from the published key and ignores caller `rateCents`/`units` (`:1748-1791`); the probe confirms `grossCents:1000` came from `OFFER-A:500:2`, not from the caller's 999999/999.
- `NO_OFFER`, `LICENCE_REQUIRED`, `UNKNOWN_NEIGHBOUR`, `CAPACITY_EXCEEDED` and `VALIDATION_ERROR` give the agent structured rejection codes rather than opaque errors (`:1682-1687,1739-1747,1779-1787,1818-1823,1889-1898`). [[lat.md/tool-domains#Result codes]]
- `dry_run` support for finance-domain mutations means a preview of the settlement can be taken against cloned state (`src/farmbench/tools/dry-run.ts#withDryRun`, `registry.ts#DRY_RUN_DOMAINS`; [[lat.md/tool-domains#Dry run]]).

## What is broken or missing for an AI agent

- **F-01 — caller price/units are authoritative in the no-offer path.** `listedOffer?.rateCents ?? numberArg(input,'rateCents',0)` and `?? numberArg(input,'units',0)` (`:1789-1791`) mean a caller sets gross; the phase cap is the only limit. This is the prompt's "caller-supplied price must be rejected" check failing by default. The scripted driver itself relies on it (`scripted.ts:540-544`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **F-07 — the schema advertises no guardrails.** `docs/reference/tools/finance-32.json` is the broad fallback (`:9-14`) with `rateCents` typed as a plain number (`:631`), `units` as number (`:899`), `offerId` as string (`:528`), `daysLate` untyped (`:197`), and **no required input fields** (the `required: ['ok','code']` at `:1006-1009` is the output schema). `input-schema-fallbacks.ts` lists these keys globally (`:303,339,341,372,374`) without tool-specific narrowing, so a native tool-caller is never told that an offer must precede settlement. [[lat.md/tool-domains#Schema fallbacks]]
- **F-02 — the ticket can succeed with no economic consequence.** The probe's post-cap call returned code `OK` with `recordedCents:0, netCents:0` and no liability/standing fields; an agent reading only the status would think the job settled.
- **Caller hours are only partially checked.** `ownerHours` defaults to `units + offFarmHours` (`:1811`) and the conflict check is conditional on the caller supplying `ownerHours`, off-farm hours being positive, or the owner being unavailable (`:1812-1815`); a pure custom-work call that omits `ownerHours` never triggers `ownerHourConflict` even though a job nominally consumes hours. [[lat.md/machinery-labor#Worker skill, authority, and standing rosters]]

## How to fix

1. Remove the caller price/units fallback (`:1789-1791`) and require a listed offer for every settlement; make the scripted driver post an offer so the reference year stays reproducible.
2. Give `record_ancillary_income` a narrow input schema with `offerId` required and reject `rateCents`/`units` as unknown fields on that tool, while keeping cost fields validated against catalog ceilings.
3. Return a distinct code (e.g. `NO_CAPACITY`/`NO_PAYABLE_WORK`) when `recordedCents === 0`, and always include `liabilityCents`/`standingHit` in the data envelope.
4. Make the owner-hour conflict unconditional for custom work (derive hours from the offer's units) and bind machine/crew capacity at the same boundary.

## Evidence

Source-verified: `src/farmbench/tools/registry/finance.ts:1717-1723,1748-1791,1811-1823,1913-1928,1930-2008,2057-2073`; `src/farmbench/tools/input-schema-fallbacks.ts:303,339,341,372,374`; `docs/reference/tools/finance-32.json:9-14,197,528,631,899,1006-1009`; `src/farmbench/runner/scripted.ts:540-544`; `src/farmbench/tools/dry-run.ts#withDryRun`; `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`. Seed-1 probe (ran): no-offer caller price 10000×10 → gross 100,000 → recorded 6,000 → cash +6,000; listed-offer call with caller 999999×999 → gross 1,000 (offer price authoritative); post-cap call → `OK`, recorded 0, no penalty. [[lat.md/enterprise-economics#Ancillary income]]
