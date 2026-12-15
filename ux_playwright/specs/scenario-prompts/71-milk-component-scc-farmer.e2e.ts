import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Milk-component and SCC farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Dairy desk with a tank strip; the
 * Lactation card; the Components card; the SCC card; the Cold-chain card; the
 * milk sale ticket; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/71-milk-component-scc-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The tank strip always shows temperature, SCC band and withdrawal state before a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Dairy desk is an empty state with no tank strip, so temperature, SCC band and withdrawal are never shown together before a sale',
    );
    await expect(
      office.getByRole('region', { name: /tank strip/i }),
    ).toBeVisible();
  });

  test('The sale ticket itemizes component and SCC adjustments and marks each as estimate or settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no milk sale ticket on the Dairy desk, so no component or SCC adjustment is itemized or marked estimate/settled',
    );
    await expect(
      office.getByText(/component adjustment/i),
    ).toBeVisible();
  });

  test('A warm tank shows the projected dump share and the cost of cooling or servicing before the player decides.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cold-chain card, dump share or cooling cost on the Dairy desk',
    );
    await expect(
      office.getByRole('region', { name: /cold-chain/i }),
    ).toBeVisible();
  });

  test('Withdrawal, SCC and temperature gates block the sale identically at every outlet, and the refusal names the release.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no milk sale path, so the withdrawal/SCC/temperature gates cannot be compared across outlets or name a release',
    );
    await expect(
      office.getByText(/SCC over the rejection limit/i),
    ).toBeVisible();
  });

  test('Worker skill affecting price is shown as a line on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale ticket, so the milker skill line affecting realized price is never shown',
    );
    await expect(
      office.getByText(/skill/i),
    ).toBeVisible();
  });

  test('Dry-off shows its economics before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lactation card or dry-off action on the Dairy desk showing its economics before confirmation',
    );
    await expect(
      office.getByRole('region', { name: /lactation/i }),
    ).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Dairy desk has no season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the tank strip or sale ticket; the lot is chosen from a labelled picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no tank strip or sale ticket with a lot picker on the Dairy desk',
    );
    await expect(
      office.getByRole('combobox', { name: /lot/i }),
    ).toBeVisible();
  });

  test('Collect kg is bounded, unit-labelled and defaulted, with the tank space remaining shown beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no collect field on the Dairy desk, so kg bounds, the unit label, the default and tank space remaining are not shown',
    );
    await expect(
      office.getByRole('spinbutton', { name: /collect/i }),
    ).toBeVisible();
  });

  test('Every ticket line is marked estimate or settled, and an unpublished component reads "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale ticket, so no ticket line is marked estimate/settled and no unpublished component can read "not published"',
    );
    await expect(
      office.getByText(/not published/i),
    ).toBeVisible();
  });

  test('A disabled sale names its failing gate on its face, and the review shows the whole deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no milk sale control, so a disabled sale cannot name its failing gate and no review stage exists',
    );
    await expect(
      office.getByRole('button', { name: /sell milk/i }),
    ).toBeVisible();
  });

  test('At 360 px the ticket has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the tank strip.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/No milking herd yet/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no milk sale ticket to measure at 360 px, axe-scan, or close with Escape back to a tank strip',
    );
    await office.getByRole('button', { name: /sell milk/i }).first().click();
  });
});
