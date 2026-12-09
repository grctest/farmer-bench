# The movement-certificate farmer

## Verdict

Playable with manual fallback - movement, standstill, disease-report and chain-audit tools are all in the session surface, but Guided Farm exposes none of them and Manual offers no premises/counterparty directory, so paperwork is possible only by typing ids.

## Player loop

Before every move or sale, read the herd's movement history, certificates and standstill clocks; log the movement (which issues the permit), report any disease order, wait out standstills, and route the sale through a legal outlet. Repeat all season without a blocked sale.

## Required actions

- Orientation: `get_observation`, `get_herd_status`, `get_livestock_movements`, `get_chain_audit`, `manage_livestock action=standstill_status`
- Movement: `manage_livestock action=movement` with `herd_id`, `head`, `toPremisesId`, `counterpartyId`, optional `certificateId`, `note`, `unreported`
- Disease/standstill: `manage_livestock action=report_disease`, `manage_livestock action=standstill_status`
- Arrival discipline: `buy_livestock`, `quarantine_herd`
- Sales: `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, `sell_product`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Movement history | No | Yes | Automated | No movement log card; text inbox only |
| Log movement / issue certificate | No | Yes, with herd picker | Automated | Destination premises and counterparty are free-text ids with no directory |
| Standstill status | No | Yes | Automated | No clock badge or release-day display |
| Report disease / order | No | Yes | Automated | No order timeline or recovery path |
| Chain audit | No | Yes | Automated | `get_chain_audit` takes only `action`; no audit panel |
| Quarantine | Yes | Yes | Automated | Guided quarantine exists but no standstill countdown |
| Sell legally | Partial | Yes | Automated | Only generic sell; no certificate/gate summary |
| Buy/introduce stock | Yes | Yes | Automated | No arrival-paperwork reminder |

## Critical gaps

- No movement action exists in the Guided catalog (`action-catalog.ts`); only `quarantine` touches this domain. Guided cannot log a movement, issue a certificate, check a standstill or report a disease.
- `toPremisesId`, `counterpartyId` and `certificateId` are free-text inputs. `TurnContext` projects fields, herds, work orders, machines, workers, housings, inventory, crops and products only (`sessions/observation.ts`), so there is no premises or counterparty list anywhere in the UI to copy ids from.
- There is no movement ledger view. `get_livestock_movements` output lands in the inbox as text, and the retention cap/page cursor are only visible inside that output.
- Chain-audit evidence is not surfaced: `get_chain_audit` exists but has no card, and the MV-02 core gap means it does not sample movements anyway.
- Standstill and quarantine clocks are not shown per herd; a sale rejection is often the first evidence of a block.
- The Guided sell action cannot pass a head count or outlet, and the Guided collect/feed-style shortcuts for `manage_livestock` submit almost empty argument sets because the fallback schema declares no required keys.
- No seed input in either human session form; a fixed-seed movement experiment cannot be reproduced.
- The AI cockpit cannot be given this compliance objective; it runs a generic agent.

## Recommended UX

- Add a Movement & Compliance card: per-herd certificate state, standstill clocks with release day, movement log with pagination, and Report disease.
- Add a Movement wizard: herd -> head -> destination premises (picker) -> counterparty (picker) -> auto-issued certificate -> confirm, with an `unreported` guarded checkbox and a warning.
- Extend `TurnContext` with premises and counterparties, and use the existing entity-picker path in `SchemaForm`.
- Surface chain-audit and retention-cap status with a "records kept" indicator.
- Show gate badges (certificate/standstill/quarantine/withdrawal) on herd tiles and in sale dialogs.

## Priority

P1: movement wizard plus standstill display. P2: premises/counterparty pickers and movement log. P3: chain-audit card and seed input.

## Acceptance script

1. Start a farm with a herd; open Manual and run `get_livestock_movements`; confirm the log and cap are visible.
2. Stage `manage_livestock action=movement` with `herd_id`, `head=1`, a destination premises and counterparty; submit and confirm the movement record and certificate.
3. Run `manage_livestock action=standstill_status`; confirm the clock and release day.
4. Attempt a sale during standstill; confirm non-destructive rejection and the enabling tool.
5. Report a disease order, advance days, and confirm the standstill clears and a legal sale succeeds.
6. Check `get_chain_audit`; note what evidence it does and does not sample.
7. Repeat a second move-and-sell cycle. Record that steps 2-5 have no Guided equivalent.

## Core dependencies (out of scope)

- MV-02 remains open: no public verification action samples `herd.movements` against `chainAuditReport` evidence; `get_chain_audit` does not sample movements.
- The movement record cap and certificate retention are engine rules.
- Sale-gate parity across outlets is a core invariant.
