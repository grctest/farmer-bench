import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Advice, rumour and price signals - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Information desk in the Market area, a
 * Grapevine card in the journal Inbox, delivered-signal cards, and the sell
 * dialog's signal picker.
 *
 * Analysis (Partially supported): the pieces of the information fantasy already
 * exist as separate, honest surfaces (a town board with rumour bands, a source
 * catalog with accuracy and bias, an advice inbox with pending reads and an
 * evidence drawer, and a marketing signal card), but they are scattered across
 * two desks with no signal picker in the sale flow, no visible ±1% cap, and no
 * preview of how a signal changes the net.
 */
const prompt = loadPrompt('sales-prompts/08-advice-rumour-price-signal-farmer.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Info desk with the Sources & plans tab open. */
async function sourcesTab(page: Page): Promise<Locator> {
  const office = await desk(page, 'Info');
  await office.getByRole('tab', { name: 'Sources & plans' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every source shows accuracy, bias, lag, cost and covered topics before a request.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await sourcesTab(page);
    // The catalog already publishes four of the five columns.
    await expect(
      office.getByRole('heading', { name: 'Source catalog' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Accuracy' }),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Bias' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Cost' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Lag' })).toBeVisible();
    test.fail(
      true,
      'gap: the source catalog is a dead table - no Request button, no topic scoping and no expected wait before paying',
    );
    await expect(
      office.getByRole('button', { name: /^Ask/ }).first(),
    ).toBeVisible();
  });

  test('A provisional observation is never presented as usable advice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Info');
    // Pending reads are listed, under the advice inbox.
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: pending reads have no "provisional, do not act yet" language or countdown, and the same-day read is not separated from the delivered signal',
    );
    await expect(
      office.getByText(/provisional, do not act yet/i).first(),
    ).toBeVisible();
  });

  test('A stale, forged or wrong-crop signal cannot be attached to a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await office.getByRole('button', { name: 'Guided sale' }).click();
    test.fail(
      true,
      'gap: no signal picker exists in the sell dialog, so attachment and refusal cannot be exercised',
    );
    await expect(
      office.getByText(/this signal is about .* not /i).first(),
    ).toBeVisible();
  });

  test('The applied signal adjustment is shown before the sale and echoed on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await office.getByRole('button', { name: 'Guided sale' }).click();
    test.fail(
      true,
      'gap: there is no signal attachment or bounded adjustment on the sale preview or ticket - the cap is applied inside the engine at the sale gate',
    );
    await expect(office.getByText(/signal adjustment/i).first()).toBeVisible();
  });

  test('Rumours always show a reliability band and their origin.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Info');
    // The town board publishes its band as a word plus dots and a percent.
    await expect(office.getByText('Town board')).toBeVisible();
    await expect(
      office.getByText(/It is a rumour, not a quote/).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/published band|reliability not published/).first(),
    ).toBeVisible();
  });

  test('The same seed produces the same signals and the same applied adjustments.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Info');
    await expect(office.getByText('Town board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no signal history or replay surface to compare two runs of the same seed',
    );
    await expect(office.getByText(/signal history/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or signal id appears on a source card or the sell dialog; the signal reads by topic, value and source.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Info');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no source card or signal picker, and the evidence drawer prints raw forecast and subject ids',
    );
    await expect(
      office.getByRole('region', { name: /source card/i }).first(),
    ).toBeVisible();
  });

  test("The sell dialog shows the signal's dates, the bounded adjustment and the net with and without it before commitment, and the signal can be detached before confirming.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await office.getByRole('button', { name: 'Guided sale' }).click();
    test.fail(
      true,
      'gap: the wizard has no signal picker, no with/without net comparison and no detach state',
    );
    await expect(office.getByText(/without the signal/i).first()).toBeVisible();
  });

  test('A pending observation never appears in the signal picker, and a source without a record reads "no record yet" rather than 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await sourcesTab(page);
    // A missing record already reads "not published", never 0%.
    await expect(office.getByText(/not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the picker does not exist, and a source without a record has no "no record yet" wording',
    );
    await expect(office.getByText(/no record yet/i).first()).toBeVisible();
  });

  test('A sale with a signal ends in an in-dialog receipt that echoes the signal and marks it used.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    test.fail(
      true,
      'gap: no signal can be attached, so no receipt can echo it or mark it used',
    );
    await expect(office.getByText(/signal used/i).first()).toBeVisible();
  });

  test('At 360 px the Information desk and sell dialog have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Info');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Grapevine card and no sell-dialog signal list, so their 360 px behaviour is unproven',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Grapevine/i).first()).toBeVisible();
  });
});
