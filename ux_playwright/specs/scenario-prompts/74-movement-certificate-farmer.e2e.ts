import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Movement-certificate farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Programs desk with a Movement log; the
 * Certificate card; the Arrival checklist; the Standstill banner; the
 * Chain-audit panel; the sale ticket; the season summary.
 *
 * Analysis (Partially supported): the sale gate names a movement standstill,
 * quarantine and a not-published certificate per herd, and the engine can
 * already return premises IDs, certificates, standstill orders and a paged
 * movement ledger, but no dashboard surface shows the movement log, the
 * certificate card, the arrival checklist or the chain-audit evidence, and the
 * movement verb itself is unreachable from Guided Farm.
 *
 * Results (prompt_results/agent-readiness-v6/movement-certificate-farmer):
 * partially functional; findings 1 critical, 0 high, 1 medium, 2 low - the
 * movement ledger can persist 257 rows against a 256-row invariant (F1), the
 * movement cap literal is duplicated (F2), MV-02 is confirmed: no public
 * verification samples movements against chain-audit evidence (F3), and the
 * certificate high-water mark depends on retained rows (F4); MV-03 is resolved.
 */
const prompt = loadPrompt('scenario-prompts/74-movement-certificate-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The movement log is paged with an explicit cursor and a count, and shows certificates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'History' }).click();
    // The History tab lists linked records only - no paged movement ledger.
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 pages the movement ledger engine-side (movementPage, page size 50, nextCursor, total, certificates), but no desk renders it - the History tab lists record links only, with no cursor or count; F1 lets the ledger exceed its 256-row invariant',
    );
    await expect(
      office.getByRole('region', { name: /movement log/i }),
    ).toBeVisible();
    await expect(office.getByText(/next page/i).first()).toBeVisible();
  });

  test('A movement action both records the movement and issues its certificate, and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 confirms one action issues the permit and appends the movement (a caller certificateId is ignored, ids are minted from state), but manage_livestock is a covered tool, so no specialist entry exposes action=movement - there is no movement card or certificate issue, and the UI never says the two happen together; F4 notes the id high-water mark depends on retained rows',
    );
    await expect(
      office.getByRole('button', { name: /log a movement/i }),
    ).toBeVisible();
  });

  test('A standstill is visible before any move or sale it blocks, with the release day.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Movement standstill', { exact: true })).toBeVisible();
    await expect(gate.getByText('Quarantine', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 publishes standstillStatus {active, pathogen, daysRemaining, reportable, movementBlocked}, but a standstill is only a gate row or header chip - there is no banner with the reason, the blocked actions and a release day beyond "N day(s) remaining"',
    );
    await expect(
      office.getByRole('region', { name: /standstill/i }),
    ).toBeVisible();
    await expect(office.getByText(/release day|sales resume/i).first()).toBeVisible();
  });

  test('The six-day arrival standstill and the purchase-record requirement are state-derived and identical at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 3 confirms the six-day arrival standstill and purchase-record requirement are state-derived and shared by every outlet, but there is no Arrival checklist - it reaches the player only as a tool-named inbox alert, and F1 makes the purchase-row pinning overflow the movement cap',
    );
    await expect(
      office.getByRole('region', { name: /arrival checklist/i }),
    ).toBeVisible();
  });

  test('A disease order blocks movement and sales, and rejection is non-destructive.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 4 confirms a reportable order blocks movement and sales non-destructively (30-day standstill, caller duration ignored, unreported is a priced violation), but report_disease and standstill_status are tool-only with no catalog verb or field set, so there is no disease-order banner and no movement form to show the rejection',
    );
    await expect(
      office.getByRole('button', { name: /report a disease/i }),
    ).toBeVisible();
  });

  test('The chain-audit panel states whether any movement was actually sampled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'History' }).click();
    await expect(
      office.getByRole('region', { name: 'Linked records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Medium, MV-02 confirmed) - there is no chain-audit evidence view; record_chain_audit asks for a chain, a duty and a free-text evidence tool, dutyEvidenceFor only scans completed work orders, and no public action samples movement records',
    );
    await expect(
      office.getByRole('region', { name: /chain audit/i }),
    ).toBeVisible();
  });

  test('A retention cap is disclosed where it could drop a needed certificate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: F1/F2 (Critical/Low) - the ledger keeps the last 256 rows while pinning the earliest purchase (which can grow it to 257 and crash the Night invariant), the cap literal is duplicated, and nothing on screen discloses that a certificate could be dropped',
    );
    await expect(office.getByText(/retention/i).first()).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 leaves economic viability not established (no 365-day run), and there is no movement-compliance season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or premises id is the only label on the movement card; premises are chosen from a named picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement card or premises picker - premisesId appears only inside a tool result, so a destination would be free text instead of a named premises choice',
    );
    await expect(
      office.getByRole('combobox', { name: /premises/i }),
    ).toBeVisible();
  });

  test('Head is a bounded whole number with its unit and default, and the remaining herd head is shown beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement head stepper with a unit, default or remaining head beside it - head/animal scope is a raw schema field',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('A missing certificate reads "not published", never "none", and the unreported option is worded as a violation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Sell' }).click();
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    // The certificate row is honest today: not checked, with the sale-time check.
    await expect(gate.getByText('Movement certificate', { exact: true })).toBeVisible();
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    await expect(
      gate.getByText(/engine checks it at sale time/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 confirms unreported:true is a priced violation (fine plus exposure of a contacted flock), not a bypass, but no movement form exists with that option - the raw `unreported` argument has no curated label, warning or consequence copy',
    );
    await expect(
      office.getByText(/unreported.*violation|violation/i).first(),
    ).toBeVisible();
  });

  test('The review shows the movement record, destination, certificate and standstill before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('region', { name: 'Species header' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement review stage or in-dialog receipt (seal, herd, head, from/to premises, certificate reference, standstill) restating the record, destination, certificate and standstill',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the log and card have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the log row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(
      office.getByRole('tablist', { name: 'Herd page sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no movement log or card to measure at 360 px, axe-scan, or close with Escape back to a log row',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await office.getByRole('button', { name: /movement/i }).first().click();
  });
});
