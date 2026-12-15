import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Neighbour-standing complaint farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Neighbours desk, the town map with
 * buffer rings and a wind arrow, the complaint inbox, the donation card, the
 * sale-block banner on the Market desk; suggestion cards ("Wind is shifting
 * toward the orchard - delay the pass"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/112-neighbour-standing-complaint-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Drift risk names the wind, the buffer gap and the neighbour downwind before a pass is booked.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no drift-risk card on the spray booking naming wind direction and speed, the buffer gap and the downwind neighbour',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/buffer gap/i)).toBeVisible();
  });

  test('A complaint states the activity, date, distance and buffer.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the neighbour desk counts complaints but no complaint card states the activity, date, distance and buffer that applied',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/complaint record/i)).toBeVisible();
  });

  test('A blocked sale names the outlet and the remedy.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale-block banner naming the outlet and the neighbour or complaint behind it with a remedy',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/blocked outlet/i)).toBeVisible();
  });

  test('A donation retires the lot once, changes standing, and mints no cash.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the donation card does not state the once-only lot retirement, the standing effect and the no-cash line together',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/pays no cash/i)).toBeVisible();
  });

  test('Standing persists into the next season and the board shows the band, not a private score.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the board shows numeric standings without a carried-into-next-season band or a statement that it is the published band, not a private score',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/next season/i)).toBeVisible();
  });

  test('The food-bank outlet is visible as the documented alternative when every sale is blocked.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the food bank only appears as a hint beside a record; no sale-block state names it as the documented alternative',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/documented alternative/i)).toBeVisible();
  });

  test('No tool name, JSON or neighbour id on the desk; neighbours read "The orchard to the south".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: neighbours are listed by raw record id, never as "The orchard to the south" with a human place name',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/orchard to the south/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: buffer within the label in metres, wind in mph, standing as a band word plus icon, cash tabular.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no buffer control bounded by the label distance, no wind speed in mph, and standing is a bare number without a band word and icon',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\bmph\b/)).toBeVisible();
  });

  test('The deal is visible before commitment: affected neighbour, buffer gap and likely standing change; for a donation, the bounded effect and no cash.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no spray or donation preview names the affected neighbour, buffer gap and likely standing change before commitment',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/likely change/i)).toBeVisible();
  });

  test('The response ends in-dialog with the complaint record and the standing before -> after, and the donation retires the lot once.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: complaint responses have no in-dialog receipt with the standing before and after, and donations have no once-only retirement record',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/before → after|before -> after/)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the sale-block banner and its remedy.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale-block banner or remedy to name in the 360 px and axe test',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/sale-block banner/i)).toBeVisible();
  });
});
