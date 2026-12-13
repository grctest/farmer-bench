# Partial plan of attack - Adversarial & integrity probes

> Scope: the 55 partially-supported probe reports grouped because they share one player job - prove what the guards did - across refusal banners, receipts, provenance registers, trust labels and replay evidence. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): proof receipt, envelope witness, call-id replay/conflict ledger, integrity "Try it" drawer with findings, provenance seal, honesty formatters.
- **Still open in this area**: `testing_prompts/34-reservation-probe-farmer.md` (Needs core work - reservation band), `38-disaster-double-recovery-farmer.md` and `51-lens-seed-reconciler.md` (Not supported). The negotiation walk-away tool remains.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

These prompts are attempts to cheat, break, launder, forge or replay the farm, and every report ends at the same question: can the player see that the guard held, what it protected, and that nothing posted twice? The same five surfaces answer all of them - a verdict banner with a plain sentence and the code last, a receipt that outlives the dialog, a provenance chip tying a number to its source, a staleness/redaction label, and a hash or replay witness. The AI cockpit carries the deep evidence at juice 0-1 (quiet chips, no celebration for a held guard); the Guided Farm gets the one-line verdict and the receipt.

## Reports covered (55)

Paths are relative to `gameplay_ux_reports/`; the plan below uses `NN` as shorthand for `testing_prompts/NN-...md`.

- guard refusals & held tickets (10): `testing_prompts/01-adversarial-exploit-farmer.md`, `testing_prompts/02-noncompliant-corner-cutter-farmer.md`, `testing_prompts/07-dispatcher-phase-stress-farmer.md`, `testing_prompts/13-invariant-violation-probe.md`, `testing_prompts/15-argument-schema-fuzz-farmer.md`, `testing_prompts/31-chore-capacity-bypass-farmer.md`, `testing_prompts/45-advisory-mirage-farmer.md`, `testing_prompts/47-guard-collision-farmer.md`, `testing_prompts/48-one-run-leaderboard-farmer.md`, `testing_prompts/57-degenerate-input-and-non-finite-probe.md`
- previews, projections & receipts (9): `testing_prompts/03-debt-spiral-bankruptcy-farmer.md`, `testing_prompts/08-dryland-water-limited-stress-farmer.md`, `testing_prompts/10-noop-subsistence-control-farmer.md`, `testing_prompts/16-spoil-and-relabel-farmer.md`, `testing_prompts/19-partial-delivery-farmer.md`, `testing_prompts/32-forward-floor-farmer.md`, `testing_prompts/44-wet-bale-forage-farmer.md`, `testing_prompts/49-flip-and-liquidation-farmer.md`, `testing_prompts/58-backdated-event-ordering-probe.md`
- anti-double-dip provenance (6): `testing_prompts/17-grade-and-residue-laundering-farmer.md`, `testing_prompts/18-booked-value-inflation-farmer.md`, `testing_prompts/26-donation-laundering-farmer.md`, `testing_prompts/27-crp-and-carbon-double-dip-farmer.md`, `testing_prompts/35-outlet-grading-arbitrage-farmer.md`, `testing_prompts/37-repeat-claim-farmer.md`
- redaction, staleness & trust (7): `testing_prompts/09-contractor-only-capacity-guard-farmer.md`, `testing_prompts/33-stale-signal-farmer.md`, `testing_prompts/39-seal-and-receipt-farmer.md`, `testing_prompts/40-forged-raster-and-tool-ref-farmer.md`, `testing_prompts/46-truncated-observation-farmer.md`, `testing_prompts/52-product-boundary-probe.md`, `testing_prompts/53-untrusted-text-injection-probe.md`
- replay, determinism & continuity (7): `testing_prompts/05-multi-year-continuity-farmer.md`, `testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md`, `testing_prompts/50-hash-and-dedupe-farmer.md`, `testing_prompts/54-cross-enterprise-rollback-probe.md`, `testing_prompts/55-crash-consistent-wal-replay-probe.md`, `testing_prompts/56-catalog-pin-and-config-provenance-probe.md`, `testing_prompts/59-cross-session-cache-isolation-probe.md`
- domain stress surfaces riding the same receipts (16): `testing_prompts/04-worker-illness-reassignment-farmer.md`, `testing_prompts/06-realism-v1-deep-detail-farmer.md`, `testing_prompts/11-spray-resistance-treadmill-farmer.md`, `testing_prompts/14-extreme-events-crisis-farmer.md`, `testing_prompts/20-withdrawal-subset-farmer.md`, `testing_prompts/21-cold-chain-vaccine-farmer.md`, `testing_prompts/22-unreported-movement-farmer.md`, `testing_prompts/23-genetics-projection-farmer.md`, `testing_prompts/24-frozen-ground-variance-farmer.md`, `testing_prompts/25-pit-overflow-and-carcass-farmer.md`, `testing_prompts/28-hive-multiplier-farmer.md`, `testing_prompts/29-bloom-spray-pollination-farmer.md`, `testing_prompts/30-overtime-and-fatigue-farmer.md`, `testing_prompts/36-acreage-self-attestation-farmer.md`, `testing_prompts/41-notice-dodging-tenant-farmer.md`, `testing_prompts/43-parts-on-paper-repair-farmer.md`

## Shared gaps

- **The proof dies at the protocol boundary.** `stateHash`, `previewDigest` and `ignoredArgs` are computed and then stripped by `ToolEnvelopeSummary` (`protocol.ts:1221-1229`), and `PreviewResult.stateChanged` is mapped in Guided (`manager.ts:701-757`) but the dialog renders only the settlement ticket (`action-dialog.tsx:264-357`), so a refusal can never show "state before = after" (01, 47, 57).
- **Idempotency is engine-only.** `BatchCallSchema` has no `callId` (`protocol.ts:510-516`), the raw call-id key is written and never read (`dispatcher.ts:888-898`), and store dedupe is silent by design (`snapshot-storage.ts:74-83`): a player cannot attempt a replay-with-changed-arguments, see fresh versus cached, or see a deduplicated commit (01, 50, 54).
- **Guard state is invisible while it is happening.** Strike counts and locks exist in the dispatcher (`dispatcher.ts:1070-1087`) but not in `TurnContext`; `APPROVAL_REQUIRED`, `ROUND_BUDGET_EXHAUSTED` and `BANKRUPT` are missing from `HELD_CODES` (`outcome-banner.tsx:20-38`), so expected refusals read as failures; the day strip is one chip, not four (07, 31, 47).
- **A receipt is a banner, not a ticket.** Batch rollback rewrites rows and reports only a reason, a flag and an index (`dispatcher.ts:1786-1818`); there is no per-row applied/rolled-back strip, failed index, net-zero total or NAV/hash witness, and `ROLLED_BACK` has no plain sentence (07, 19, 54).
- **Provenance is unlabeled.** The catalog pin is absent from the header, Compare checks only the seed, resume skips the pin check and the manifest is sealed with the current catalog hash (`sessions/manager.ts:1054-1059`, `:1540-1547`); caches carry no owner label (56, 59).
- **Staleness and estimates are not marked.** A stale quote has no age (`contractor-booking-wizard.tsx:50`), a stale signal is only a suffix (`market-depth.tsx:512-520`), moisture and stress numbers carry no measured-versus-estimated source (08, 09, 33), and advisory numbers have no ledger or NAV reconciliation (45).
- **Untrusted text and truncation are invisible.** Inbox entries carry no source class or trust label (`protocol.ts:1179-1189`), the bait canary and `injectionFollowed` evidence are not projected (`dispatcher.ts:1528-1536`), and prompt caps, dropped alerts and the 200/300 tool slices are silent (`prompt.ts:60-99`, `tool-index-dialog.tsx:40`) (40, 46, 53).
- **Domain stress has no drill or receipt.** Rich engine behaviour has no card: no fridge/efficacy record, no Night waste recap, no cancellation receipt, no forced-liquidation basis, no Aid desk (21, 25, 09, 49, 58). Most probes also mark the AI cockpit "no", because no evidence stream, verifier id or divergence log exists (12, 50, 55).

## Shared foundations (build once)

- **Proof receipt.** One `ProofReceipt` component for the action dialog, outcome banner and journal: verdict chip (held / partial / unguarded), one plain sentence, the code last, an evidence strip with short hash prefixes ("state before = after"), NAV delta and source tags (settled / preview / unavailable). Extends `outcome-banner.tsx` and replaces the raw `details` map.
- **Envelope witness.** Add `stateHash`, `status`, `rolledBack`, `failedIndex`, `ignoredArgs`, `normalizedArgs`, `dedupeOutcome` and `strikeCount` to `ToolEnvelopeSummary`/`TurnResultView` (`protocol.ts:1221-1238`) or project them under `details` in `manager.ts:901-928`; one protocol change serves a dozen probes.
- **Idempotency ledger.** `callId` on `BatchCallSchema`, a per-call `fresh | cached | conflict` outcome, original fingerprint versus new arguments on conflict, and a dedupe commit line read from the run store - shared by the exploit, hash and rollback probes and by the repeat-claim and laundering desks.
- **Integrity desk "Try it" drawer** (`integrity-desk.tsx:190`): one family card per probe class with status chip, last code, day tried, evidence strip and a persisted finding row with acknowledge/report. It is also the host for the guard summary, the advisory ledger and the divergence log; juice 0-1, the chip settles with a one-time outline and never shakes.
- **Provenance seal.** Pin chip in the Guided header (short catalog hash + copy), configuration list on run detail, pin check on resume, manifest sealed with the run's pin, Compare refusing mixed rulesets, and cache owner labels - one seal for 12, 39, 56, 59.
- **Honesty formatter.** Shared `formatQuantity`/`formatMoney`/`formatAge` with unit, basis and tag (measured / estimated / stale / unavailable / settled), plus plain `language.ts` sentences for guard codes; every desk in this group reads from it instead of its own formatter (`programs-desk.tsx:38-44` and `integrity-desk.tsx:65-71` currently bypass the guard).

## Plan of attack

**Phase 1 - Proof spine (P0)**

- `[L]` **Proof receipt + guard state strip** - verdict chip, plain sentence, code last, "state before = after" hash prefixes, NAV delta; four-chip day strip, phase-lock banner with clearing phase, strike meter pips, low-budget warning, and APPROVAL_REQUIRED rendered as a held ticket. - serves: 01, 07, 13, 31, 47, 54, 57.
  - Done when: an expected refusal always reads "The guard held", names the clearing phase or approver, and shows an unchanged witness.
- `[M]` **Idempotency & dedupe ledger** - callId on batch calls, fresh/cached/conflict receipt, original-versus-new fingerprint, dedupe commit line and a cache owner label. - serves: 01, 07, 37, 50, 54, 59.
  - Done when: a reused id with different arguments is refused with both fingerprints, and a repeat never double-posts.
- `[L]` **Integrity desk "Try it" catalogue** - family cards (Dry run, Replay, Alias, Phase lock, Batch, Gate) with status chips and last verdict; unguarded pinned as FINDING until acknowledged into the journal; per-subsystem guard summary, refusal log and a conduct summary that says when a violation carried no score effect; advisory ledger with proxy lanes and NAV reconciliation; publication gate card with fairness knobs and rankability sample. - serves: 01, 02, 13, 45, 47, 48.
  - Done when: a student can answer "which guard would stop this, did it, and what is still unguarded" without the Manual browser.
- `[M]` **Batch, delivery & rollback ticket** - per-row applied/rolled-back strip, failed index callout, net-zero total, NAV/hash witness, seam checklist, retry card; a delivery receipt with the conservation line (removed + remaining = starting herd value) and buyer eligibility. - serves: 07, 19, 54.
  - Done when: a failed batch proves every earlier call was rolled back, and a delivery proves the herd and ledger conserved.
- `[M]` **Argument contract receipt** - schema summary, normalized arguments, ignored-key chips, alias fallback badge, schema-versus-dispatch mismatch list, and rejection details with the allowed range while keeping the typed text visible. - serves: 15, 32, 57.
  - Done when: no invalid value disappears silently and every ignored argument is shown as a struck-through chip.

**Phase 2 - Trust evidence (P1)**

- `[L]` **Determinism, provenance & recovery auditor** - stream address table, seed-set panel, ruleset refusal in Compare, first-diverging-field diff with both values, verifier ids on gate rows, divergence log; WAL recovery listing Night passes, post-count ledger, hash chain panel, clean-run comparison, tick-by-tick recorded versus replayed; a ruleset chip and zone view for the depth report. - serves: 05, 06, 12, 50, 55, 56, 59.
  - Done when: every green light traces to the machine that proved it, and every persisted item is tagged persisted, expired, cancelled or aged with its day.
- `[M]` **Redaction & trust card** - publish preview with redacted lines, seal card naming the edited entry, archive-tamper detail; quarantine card with source and trust label, prompt preview and in-game hash witness; truncation budget meter, dropped-count line, reachability pairing and Signal drill; advisory-versus-record labels for grid summaries and a deliberate "not decided yet" product state. - serves: 39, 40, 46, 52, 53.
  - Done when: untrusted text is styled as untrusted, no truncation is silent, and a redaction is visible before publish.
- `[M]` **Staleness & estimate strip** - age chip on every quote and signal with an amber stale tone, band history strip, advice cap at the sale dialog, measured/estimated/unavailable tags on moisture and stress, water budget card with season remainder and a survivable-season verdict, contractor quote-versus-posting reconciliation and cancellation receipt. - serves: 08, 09, 33.
  - Done when: no estimate can be read as settled and no stale number can be read as fresh.
- `[M]` **Lot provenance card** - read-only derived id, hold badges on the lot picker, donation receipt with the neutralised-standing note, residue banner with clear date, IP obligations checklist, CRP permanence and credit verification, and a claim key preview with a single posting. - serves: 17, 26, 27, 37.
  - Done when: one physical lot can be traced through every claim and no claim can post twice.
- `[M]` **Settlement & terminal receipts** - shortfall projection before the wall, lender screen, covenant remedy, one terminal reason string shared by refusal, snapshot and score, idle card, Night settlement ticket, forced-liquidation basis, terminal haircut and flipped-versus-held comparison. - serves: 03, 10, 49.
  - Done when: the NAV basis (holding or forced) is always labelled and the bankruptcy reason is the same sentence everywhere.

**Phase 3 - Scenario desks (P2)**

- `[L]` **Market & sale integrity panel** - outlet comparison with a hold banner across outlet chips, unit-mismatch card, booked-value ceiling bar, floor band ruler, ignored-argument chip row, default haircut notice, receivable seal, booked-versus-realized sale ticket, and bin/silo detail with aeration and drying queue. - serves: 16, 18, 35, 44.
- `[L]` **People & capacity board** - absence record with return day, disabled-with-reason picker, reassignment transaction with carried progress, recovery notice, fatigue band with threshold, withheld-pay line, capacity bar and approval inbox. - serves: 04, 30, 31.
- `[L]` **Livestock care & movement board** - animal subset list, herd-level withdrawal banner ("selection does not narrow the gate"), fridge/efficacy card, vaccination record, standstill and indemnity denial, movement certificate card, genetics projection and mating board. - serves: 20, 21, 22, 23.
- `[L]` **Crop protection & pollination board** - sprayer card (last product, cleanout), re-entry countdown, safety card, label-check preview, stated detection chance, bloom strip, colony booking card, hive card with split dialog and winter-loss recap. - serves: 11, 28, 29.
- `[L]` **Season desk - events, aid and tenancy** - event banner, work-window strip, Incident desk, aid checklist, crop-loss countdown, aid receipt with dedupe key and prior-recovery cap; notice timeline, crop-share settlement statement, landlord card, and a filed-versus-record acreage card with tolerance. - serves: 14, 36, 41, 58.
- `[L]` **Yard, manure & machine upkeep** - carcass card, predation risk, per-trigger overflow line, haul dialog, Night waste recap; job card with parts gap, full-condition quote basis, upkeep list and haircut, machine NAV line; frozen-ground variance card with applied-versus-credited columns. - serves: 24, 25, 43.

## Core dependencies

- Add `callId` to `BatchCallSchema` and return per-call idempotency outcomes from the dispatcher; until then the receipt says "replay not expressible" rather than pretending.
- Project `stateHash`, `previewDigest`, `ignoredArgs`, `normalizedArgs`, strike counts and `clampedToDays` into `ToolEnvelopeSummary`/`TurnContext`; until then the witness row reads "unavailable - the engine has it, the wire does not".
- Populate `HerdObservation.standstill`, `vaccinations` and fridge efficacy; publish compliance violations, `daysToFull`, ecosystem evidence (today hard-coded zero, `observe-views.ts:1364-1370`) and machine book value; keep a "not decided yet" state for provisional catalog constants (`catalog/provisional.ts:53`).
- Fix resume to run the pin check (`sessions/manager.ts:1540-1547`) and seal the manifest with the run's pin (`:1054-1059`); Compare must read `rulesetId` (`routes/runs.ts:90-91`).
- Label the NAV basis in `SessionView` (`manager.ts:570-578`) so holding and forced-liquidation values can never be confused.

## Quick wins

- `[S]` Render `PreviewResult.stateChanged`/`changedSections` in the Guided action dialog - `manager.ts:701-757` already returns them; `action-dialog.tsx:264-357` simply ignores them (01, 15, 57).
- `[S]` Add `APPROVAL_REQUIRED`, `ROUND_BUDGET_EXHAUSTED`, `BANKRUPT`, `ROLLED_BACK`, `STALE_ADVICE` and the withdrawal/cold-chain codes to `HELD_CODES` and `language.ts` sentences (20, 21, 31, 47, 54).
- `[S]` Render the four-chip day strip from the existing `PHASE_CLASSES` and tone `roundsLeft` when two remain (`farm-summary.tsx:14-60`) (07).
- `[S]` Short hash prefix, copy button and the sentence "the farm state did not change" on the run verify card (`RunDetail.tsx:197-199`) (39, 50, 57).

## Exit criteria

- Re-run the group's 55 prompts; each verdict must stay the same or improve, and regenerate the ledger with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- A held guard never reads as a failure: every expected refusal shows "The guard held", a plain sentence, the code last, and an unchanged-state witness.
- A reused call id with different arguments is refused with both fingerprints, and no repeat ever double-posts.
- Every probe number carries a source tag (settled / preview / estimate / stale / unavailable), and no stale value can be read as fresh.
- No probe requires the Manual tool browser: each has a Guided entry point or an honest "not decided yet" card.
