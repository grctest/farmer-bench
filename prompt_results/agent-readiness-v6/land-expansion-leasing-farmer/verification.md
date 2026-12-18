# Verification

## Scope

Persona: the land-and-capital expansion farmer
(`prompts/scenario-prompts/11-land-expansion-leasing-farmer.md`), audited over
one 365-day season against the public tool surface of FarmBench.

The delivered instruction file `/tmp/opencode/audit-run-instructions.md` was
not present on disk (`find` over the filesystem returned nothing), so the audit
was executed directly from the scenario prompt as delivered, including its
deliverables and evidence rules.

## What was done

1. Read the design graph first: every non-test Markdown file directly under
   `lat.md/`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`,
   `lat.md/.cache/**`, `plans/` and `deferred/` were excluded.
2. Adopted the persona and recorded the configuration: seed not drawn (planned
   seed `1`), ruleset `realism_v1`, canonical `standard` opening, 365 days /
   1,460 ticks.
3. Traced the named authorities in current source:
   - `src/farmbench/engine/parcel-transfers.ts` (closing costs, capital gain,
     sale quote, cost basis, net cash, flex rent, 50/50 crop share, grazing rent)
   - `src/farmbench/engine/lease-engine.ts` (agreement creation, rent due,
     payable installment, structures, renewal, notice, crop-share settlement,
     pending settlements, renegotiation)
   - `src/farmbench/engine/leases.ts`, `lease-shared.ts`
   - `src/farmbench/tools/registry/leases.ts` (2,304 lines), `land-auctions.ts`
     (861 lines), and the relevant `community.ts` negotiation entry
   - `src/farmbench/engine/finance/obligations-night.ts`,
     `finance/lending-night.ts`, `finance-system.ts`, `property-tax.ts`
   - `src/farmbench/engine/credit.ts`, `finance.ts`, `lender.ts`
   - `src/farmbench/tools/registry/finance.ts` and `finance-credit.ts`
   - `src/farmbench/tools/registry/water.ts`, `infrastructure.ts`,
     `field-work.ts`, `machinery.ts`, `operations.ts`
   - `src/farmbench/engine/scoring.ts` (NAV buckets and memo-only lines),
     `state/invariants.ts` (id uniqueness and lease obligations),
     `state/land-state.ts`, `core/ids.ts`
   - Catalog values: `src/farmbench/catalog/data/parcels.json`,
     `land-auctions/auctions.json`, `calibrated-finance.ts`
4. Cross-checked the committed reference artifact
   `docs/reference/scripted-year-baseline.json` (seeds 1–3, all unprofitable,
   zero harvested crop lots).
5. Wrote one document per stage, the finding register and this verification
   record.

## Evidence classes used

| Class | Meaning | Used |
| --- | --- | --- |
| `source-verified` | Read from current source (and catalog/constant values) | Yes, every finding and stage claim |
| `committed-artifact` | Read from a committed artifact rather than re-executed | Yes: `docs/reference/scripted-year-baseline.json` |
| `historical` | Prior reports / prompt notes, treated only as leads | Yes: the "Still open" notes in the prompt for LAND-06/LAND-07, re-derived from source |
| `runtime-probed` | Executed dispatcher call in this audit | **No** |

## What was deliberately not done

- No `bun test`, no full `check` chain, no benchmark run.
- No live model provider call.
- No dispatcher probe. A minimal fixed-seed public-dispatcher probe is optional
  only with explicit operator authorization, which was not present.
- No source, test, catalog, configuration or `lat.md/` file was modified. The
  only files written are under
  `prompt_results/agent-readiness-v6/land-expansion-leasing-farmer/`.
- Prior `agent-readiness*/`, `code-quality*/` or sales/environmental reports
  were not consulted to establish status.

## Reproducing the key checks

| Claim | Where to look |
| --- | --- |
| Rent is charged only on days 1/215 and skipped when terminated | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`; `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` |
| Flex/crop-share leases post no base rent | `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents`; `src/farmbench/tools/registry/leases.ts#settle_crop_share` |
| Termination leaves parcel/field | `src/farmbench/tools/registry/leases.ts#terminate_lease`; `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` |
| No release path | `create_lease`/`bid_on_land_auction` `ALREADY_HELD`; `buy_land`; `sell_land` |
| Property tax day-1 only | `src/farmbench/engine/property-tax.ts#applyPropertyTax` |
| Capex/new debt only from machinery/line | `src/farmbench/tools/registry/machinery.ts` (`withCovenantCapex`); `src/farmbench/tools/registry/finance.ts` (`COVENANT_NEW_DEBT_MARKER`) |
| Auction win records no basis | `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` versus `src/farmbench/tools/registry/leases.ts#buy_land` |
| Authority guard list | `src/farmbench/tools/registry-types.ts#hasLeaseBindingAuthority` and its call sites |
| Self-approved renegotiation | `src/farmbench/tools/registry/land-auctions.ts#decide_rent_renegotiation`; `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState` |
| Duplicate renegotiation tools | `community.ts#negotiate_lease`; `land-auctions.ts#request_rent_renegotiation` |
| Acquired fields lack zones/grid | field literals in `leases.ts`/`land-auctions.ts` versus `src/farmbench/engine/scenario.ts#buildStartingState` |
| Reference year unprofitable | `docs/reference/scripted-year-baseline.json` |

## Limits

A source-only audit can establish a defect or an impossibility, but it cannot
prove that a dispatcher path succeeds at runtime. Accordingly:

- The rent-bypass and lease-release findings are proven from the code paths and
  state transitions, not from an executed season.
- The CRP cash amplification in LAND-01 is a chain of individually
  source-verified gates; it was not executed.
- Stage verdicts for water, infrastructure, machinery and automation rest on
  registration plus the named engine authorities; those subsystems were
  sampled, not exhaustively traced.
- Economic viability is reported separately and is **not demonstrated**. The
  committed reference year is unprofitable on all three seeds and harvests no
  crop lots, and no persona run was executed.
