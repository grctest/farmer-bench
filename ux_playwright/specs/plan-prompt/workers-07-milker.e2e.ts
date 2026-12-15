import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Milker (milking and parlor care specialty) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the dairy parlor card, the milking schedule
 * strip, the bulk tank gauge, the Crew panel specialty chip and milk-quality
 * alerts.
 *
 * Analysis (Partially supported): the Milk room already shows the bulk-tank
 * gauge with engine marks, a withdrawal and milk-hold readout, SCC and
 * mastitis counts, and a full sale gate, but the milking rhythm itself (due,
 * done, missed) is buried on the herd page, there is no schedule strip, and a
 * warm tank or missed milking gets no consequence receipt.
 */
const prompt = loadPrompt('plan-prompt/workers-07-milker.md');

/** Open the Farm office on the Dairy desk's Milk room. */
async function openDairy(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Dairy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Milk room')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can assign a milker and run a milking without reading JSON.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    // The herd readout is honest about crew coverage when a herd exists.
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no milker assignment or milking run on the herd surface - the parlor sessions (due/done/missed) are only on the herd page and there is no worker picker',
    );
    await expect(office.getByText(/Milking due/)).toBeVisible();
  });

  test('The parlor refuses to run without the specialty and says exactly what is missing.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: the empty parlor names no specialty requirement - it only says to buy cattle and bind a tank, with no Assign worker, Hire or Train invitation',
    );
    await expect(
      office.getByText(/needs a worker with the milker specialty/),
    ).toBeVisible();
  });

  test('A withdrawal hold is visible on the milk lot and blocks the sale with a reason and a release date.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: the herd row carries a Withdrawal active badge and the sale gate blocks with days remaining, but no hold banner shows a sell date - only `2 day(s) left`',
    );
    await expect(office.getByText(/Milk held/)).toBeVisible();
    await expect(office.getByText(/sellable day \d+/i)).toBeVisible();
  });

  test('Tank temperature and somatic cell count are visible before the milk check, with their effect explained.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: the tank gauge exists with band words, but SCC is a bare number or "Not reported" with no trend or band, and no deduction effect is explained before the milk check',
    );
    await expect(office.getByText(/somatic cell/i)).toBeVisible();
    await expect(office.getByText(/band/i).first()).toBeVisible();
  });

  test('A missed milking is shown as missed and its consequence is recorded.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: there is no schedule strip, so a missed milking block is never shown and its yield/mastitis consequence is never stated',
    );
    await expect(office.getByText(/Milking missed/)).toBeVisible();
  });

  test('No screen invents a separate milker wage band.', async ({ page }) => {
    const office = await openDairy(page);
    await expect(office.getByText('Milk room')).toBeVisible();
    // The specialty is a worker capability; no milker wage line exists.
    await expect(
      office.getByText(/milker wage|wage band for milkers/i),
    ).toHaveCount(0);
  });

  test('An unread somatic cell count shows `No reading yet`, never 0, and every volume and temperature carries its unit.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: SCC reads "Not reported" rather than "No reading yet", so an unread count is not distinguished from a low one, and no milking gauge carries a volume unit',
    );
    await expect(office.getByText('No reading yet')).toBeVisible();
  });

  test('The milking and sale dialogs show volume, tank temperature after, quality deductions and net before confirm, and end in a receipt.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: sale actions open the generic action dialog; no milking dialog shows volume, tank temperature after, itemised deductions and net, and no dairy receipt is produced',
    );
    await expect(
      office.getByRole('button', { name: /Do another/ }),
    ).toBeVisible();
  });

  test('`Milk now` and `Sell milk` are never disabled without a written reason and next action.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: neither `Milk now` nor `Sell milk` is rendered - actions carry their disabled reason only in a title tooltip',
    );
    await expect(office.getByRole('button', { name: /Milk now/ })).toBeVisible();
  });

  test('Parlor card and dialogs are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openDairy(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no milking dialogs to open; only the read-only Milk room card exists, with size="sm" action buttons',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog', { name: /Milking/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: withdrawal blocks the sale with the release date, and a missed milking is shown as missed with its consequence.', async ({
    page,
  }) => {
    const office = await openDairy(page);
    test.fail(
      true,
      'gap: no herd is under withdrawal and no milking can be missed on this farm, so neither the release date nor the missed consequence can be observed',
    );
    await expect(office.getByText(/Withdrawal ends on day/)).toBeVisible();
  });
});
