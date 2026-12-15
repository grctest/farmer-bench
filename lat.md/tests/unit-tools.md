---
lat:
  require-code-mention: true
---
# Tool unit tests

Unit tests for the tool registry, handlers, schemas, and work-order plumbing.

## advisor and standing tools

Verifies advisor and standing tools: get_advice derives guidance from the settled cash position; get_standing derives a band from cash, debt and the outstanding line.

Covers [[tests/unit/tools/advisory-standings.test.ts]] with 2 tests.

## exception classification

Verifies exception classification: domain errors keep their stable code; unexpected RangeError/TypeError are harness faults.

Covers [[tests/unit/tools/boundary.test.ts]] with 8 tests.

## argument validation at the boundary

Verifies argument validation at the boundary: non-object args are rejected without reaching a handler; declared schemas reject missing, mistyped, and unknown fields.

Covers [[tests/unit/tools/boundary.test.ts]] with 5 tests.

## registry-wide throw sweep

Verifies registry-wide throw sweep: no handler exception rejects a call; every code is registered.

Covers [[tests/unit/tools/boundary.test.ts]] with 1 test.

## result-code inventory

Verifies result-code inventory: every literal handler code is registered in the taxonomy.

Covers [[tests/unit/tools/boundary.test.ts]] with 2 tests.

## alias table and indexes

Verifies alias table and indexes: every documented snake_case alias mirrors to its canonical key; registry names are unique and lookups match the linear scan.

Covers [[tests/unit/tools/boundary.test.ts]] with 3 tests.

## get_season_manifest reads a persisted bundle

Verifies the season-manifest tool returns a valid persisted bundle, reports NOT_FOUND when absent, and rejects a malformed bundle.

Covers [[tests/unit/tools/season-manifest-tool.test.ts]] with 1 test.

## one-off task dispatch ()

Verifies one-off task dispatch: vague instructions cost 1.5x precise ones for the same chore; unwritten orders fail; unsupervised night stock work fails closed.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 16 tests.

## pay, retention and reliability levers ()

Verifies pay, retention and reliability levers: pay_bonus lifts morale and wages, records the seam and posts cash; pay_bonus requires a lever and funded cash.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 3 tests.

## overhead reserve scheduling discipline ()

Verifies overhead reserve scheduling discipline: booking at 100% of nominal queues under the default reserve; an explicit zero reserve runs the hero schedule on purpose.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## CDL and roadside discipline ()

Verifies CDL and roadside discipline: non-CDL hauling past the exemption distance is blocked at dispatch; a CDL driver clears the roadside gate.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## contractor spec and cancellation discipline ()

Verifies contractor spec and cancellation discipline: spec bookings lock terms; cancelling collects the 25% penalty; off-term cancellation rates and under-quoted panic rates fail.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## behind-the-machine verification ()

Verifies behind-the-machine verification: a precise spray setup passes coverage; a vague one is caught.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 1 test.

## instruction audit linkage ()

Verifies instruction audit linkage: vague work-order wording is flagged; precise wording is not; husbandry tasks record their instruction wording.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## financed purchases conserve cash

Verifies financed purchases conserve cash: financed buy leaves cash unchanged and adds exactly cost in debt.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## option settlement uses the engine mark

Verifies option settlement uses the engine mark: absurd caller mark settles identically to no mark.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## elevator settlement uses the market price

Verifies elevator settlement uses the market price: absurd caller price settles identically to no price.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## specialty settlement consumes inventory

Verifies specialty settlement consumes inventory: settlement without a lot is rejected with no cash movement; absurd caller price settles identically and decrements the lot.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 2 tests.

## livestock sale and cull use the engine cull value

Verifies livestock sale and cull use the engine cull value: absurd sale price pays identically to no price, cash synced; absurd cull price pays identically to no price.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 2 tests.

## rejected plantings leave no diagnostic residue

Verifies rejected plantings leave no diagnostic residue: CRP violation plus later validation failure keeps state hash.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## zone commit failures throw with order and zone context

Verifies zone commit failures throw with order and zone context: acres mismatch throws instead of silently skipping.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## market fixture sanity

Verifies market fixture sanity: fresh runs price corn above zero.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## get_financial_report tool

Verifies get_financial_report tool: summarizes ledger postings inside an inclusive day window; returns monthly year-to-date totals and supports account categories.

Covers [[tests/unit/tools/financial-report.test.ts]] with 4 tests.

## information tools leak only agent-visible data

Verifies information tools leak only agent-visible data: read-only information tools never expose seeds, RNG or hidden state; scouting history paginates every retained record exactly once.

Covers [[tests/unit/tools/info-leak-pagination.test.ts]] with 2 tests.

## information economy

Verifies information economy: sensors cost cash and owner time and install on a field; a weather station tightens forecast confidence without exposing truth.

Covers [[tests/unit/tools/information-economy.test.ts]] with 9 tests.

## observation leakage

Verifies observation leakage: observation contains only agent-visible fields; summarizes current-day activity, active alerts, and near-term deadlines.

Covers [[tests/unit/tools/leakage.test.ts]] with 4 tests.

## configure_machine as a standalone planning tool ()

Verifies configure_machine as a standalone planning tool: an oversized implement behind a small power unit is incompatible; a matched implement binds with field-edge time for planning.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 5 tests.

## lead times gate acquisition, used kit is immediate ()

Verifies lead times gate acquisition, used kit is immediate: a class-7 combine ordered in January is not delivered for two weeks; a used planter arrives yard-immediate with a worn condition.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## repair as scheduled downtime with express and parts ()

Verifies repair as scheduled downtime with express and parts: a repair parks the machine until its ready tick; express costs more.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 1 test.

## calibration debits bite through dispatcher work ()

Verifies calibration debits bite through dispatcher work: a stamped sprayer passes verification; a lapsed debit is caught; a lapsed planter debit is caught behind planting.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## fuel logistics through the dispatcher ()

Verifies fuel logistics through the dispatcher: yard capacity binds, per-machine tanks fill to space, winter grade stamps; a machine that runs dry stalls its order instead of burning cash.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## one-off chores across the full set ()

Verifies one-off chores across the full set: feeding assists join scouting, water, records, night and lambing coverage; an unknown chore kind is rejected.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## pay and reliability levers ()

Verifies pay and reliability levers: a bonus lifts morale and posts cash; a forced no-show binds no hours; a late arrival prices the lost time while keeping the binding.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## tick-level reserve: activation holds the line ()

Verifies tick-level reserve: activation holds the line: the auto-dispatch path never binds beyond physically free slots.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 1 test.

## behind-the-machine verification per check kind ()

Verifies behind-the-machine verification per check kind: a loss check reads combine settings off the harvest record.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 1 test.

## CDL, contractor spec and auction settlement ()

Verifies CDL, contractor spec and auction settlement: long hauls need a CDL; the exemption covers the home elevator; contractor spec terms lock a window and price panic at 25%.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 3 tests.

## update_memory tool

Verifies update_memory tool: rejects malformed patches without changing memory; applies a valid patch after validation.

Covers [[tests/unit/tools/memory.test.ts]] with 12 tests.

## tool reference drift

Verifies tool reference drift: committed tool manifest matches the live registry; committed per-domain tool files cover every registered tool once.

Covers [[tests/unit/tools/reference-drift.test.ts]] with 2 tests.

## tool registry inventory

Verifies tool registry inventory: the agent tool set is exactly the canonical union; dry-run previews stay scoped to mutating domains.

Covers [[tests/unit/tools/registry-inventory.test.ts]] with 2 tests.

## tool schema version and dry_run surface

Verifies tool schema version and dry_run surface: every exported schema carries the current schema version; dry_run-capable tools declare an explicit dry_run argument schema.

Covers [[tests/unit/tools/registry-schema-version.test.ts]] with 3 tests.

## tool registry schema export

Verifies tool registry schema export: emits one valid JSON-Schema descriptor per tool with stable identity; schema export is deterministic and cached across calls.

Covers [[tests/unit/tools/registry-schemas.test.ts]] with 2 tests.

## model payload secrecy boundary

Verifies model payload secrecy boundary: tool schemas contain no secrets or hidden-state keys; observations across seeds leak no raw seed, RNG, or future values.

Covers [[tests/unit/tools/secrecy.test.ts]] with 2 tests.

## tool arg keys

Verifies tool arg keys: leaves non-objects alone; returns the input unchanged when there is nothing to mirror.

Covers [[tests/unit/tools/tool-arg-keys.test.ts]] with 7 tests.

## §E blocking partition

Verifies §E blocking partition: only PHI/REI/PLANT_BACK/BUFFER block; rates never do.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 1 test.

## §E spray create: off-label rate books per zone, never blocks

Verifies §E spray create: off-label rate books per zone, never blocks: 2x label on one zone creates the order with over-rate warnings; unknown product has no gate (legacy passthrough).

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 2 tests.

## §E spray create: setback blocks per zone in realism_v1

Verifies §E spray create: setback blocks per zone in realism_v1: riparian zone refuses while the far zone is evaluated independently; standard ruleset keeps the legacy warn-only path on the same breach.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 3 tests.

## §E spray create: PHI/REI refuse per zone, only where targeted

Verifies §E spray create: PHI/REI refuse per zone, only where targeted: PHI breach blocks the sprayed zone; neighbor zones are not evaluated; REI breach blocks the sprayed zone.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 3 tests.

## §E fertilize create: top-dress cut-off carries per-zone lines

Verifies §E fertilize create: top-dress cut-off carries per-zone lines: late top-dress on a zoned order blocks with zone detail.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 1 test.

## delegation hierarchy and task review

Verifies delegation: the run starts with only the owner, hiring a foreman builds a tree, non-foremen cannot supervise, foreman span is bounded, task verification records review, and critical unreviewed lifecycle work fails closed at Night.

Covers [[tests/unit/tools/delegation-hierarchy.test.ts]] with 5 tests.

## season manifest tool

Verifies that `get_season_manifest` reads a committed season bundle and reports `NOT_FOUND` for an unknown season id.

Covers [[tests/unit/tools/season-manifest.test.ts]] with 1 test.

## crew availability hint

Verifies that a fresh farm's observation points at `hire_worker` and that a delegation rejection names the enabling tool.

Covers [[tests/unit/tools/crew-hint.test.ts]] with 2 tests.

## profit opportunity observation

Verifies that `Observation.opportunities` and `get_profit_levers` expose the same currently visible levers with their prerequisite tools.

Covers [[tests/unit/tools/crew-hint.test.ts]] with 1 test.

## p0 land integrity

Verifies p0 land integrity: sell_land ignores caller price and basis and settles from the engine quote, and auction bid paths keep caller-controlled terms from changing settlement.

Covers [[tests/unit/tools/p0-land-integrity.test.ts]] with 6 tests.

## enabling-tool coverage

Verifies that every scanned tool refusal names a registered enabling tool, is allowlisted as terminal, or is accepted by the enabling-tools baseline, and that no published hint points at a phantom tool.

Covers [[tests/unit/tools/enhancing-tool-coverage.test.ts]] with 6 tests.

## infrastructure registration surfaces

Verifies registration refuses a full inventory and an unknown field before cash moves.

The description matches the engine-owned fields, the generator deadline names refuel_generator and clears once fuelled, and a generator watch row reports the power affect with the power status tool.

Covers [[tests/unit/tools/infrastructure-registration.test.ts]] with 6 tests.
