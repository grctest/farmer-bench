import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Dairy-cull and replacement farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Dairy desk with a roster table; the Cull
 * card; the Replacement market sheet; the Arrival checklist; the Outlets
 * comparison; the season summary.
 */
const prompt = loadPrompt('scenario-prompts/72-dairy-cull-replacement-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The cull quote is state-derived and the player cannot raise it with a label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The Sell tab does publish a cull quote block...
    await expect(office.getByText('Cull quote')).toBeVisible();
    // ...but the quote shows no basis, deductions or "you cannot raise it" note.
    test.fail(
      true,
      'gap: the Cull quote block is a linked-record list with no class, weight, per-head price, deductions or note that a player label cannot raise it',
    );
    await expect(office.getByText(/cannot raise/i)).toBeVisible();
  });

  test('Every outlet shows the same standstill, quarantine, withdrawal and certificate flags.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Outlets comparison, so the standstill, quarantine, withdrawal and certificate flags are never shown side by side',
    );
    await expect(
      office.getByRole('region', { name: /outlets/i }),
    ).toBeVisible();
  });

  test('Empty stalls and days empty are visible before a purchase decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the roster shows head occupancy but no empty-stall count or days-empty figure before a replacement purchase',
    );
    await expect(office.getByText(/empty stall/i)).toBeVisible();
  });

  test("A replacement's age, weight, lactation and price basis are shown before purchase.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Replacement market sheet showing age, weight, lactation and price basis before purchase',
    );
    await expect(
      office.getByRole('region', { name: /replacement/i }),
    ).toBeVisible();
  });

  test('Auction commission and bid spread are itemized on the net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no auction outlet row exists on the cull card, so commission and bid spread are never itemized on a net',
    );
    await expect(office.getByText(/bid spread/i)).toBeVisible();
  });

  test('Processor slots and pickup receivables are visible and finite.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: processor slot capacity and pickup receivables are not shown on the Animals desk',
    );
    await expect(office.getByText(/processor slots/i)).toBeVisible();
  });

  test('The season summary separates technical support from economic viability.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no turnover season summary separating technical support from economic viability',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or animal id appears on the roster, cull card or market sheet; herds and outlets are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull card or market sheet with labelled herd and outlet choices; the roster is a herd list, not a per-animal roster',
    );
    await expect(
      office.getByRole('combobox', { name: /outlet/i }),
    ).toBeVisible();
  });

  test('Cull head is a bounded whole number with its unit and default, and the quote total updates from it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull head stepper, no unit, no default and no quote total to update',
    );
    await expect(
      office.getByRole('spinbutton', { name: /cull head/i }),
    ).toBeVisible();
  });

  test('A blocked outlet is disabled with its gate named, and a missing quote reads "not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no outlet rows exist to be disabled with a gate, and a missing cull quote is an empty linked list rather than "quote not published"',
    );
    await expect(office.getByText(/quote not published/i)).toBeVisible();
  });

  test('The review shows the quote, outlet net, replacement price and stall change before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cull/replace review stage restating quote, outlet net, replacement price and stall change, and no in-dialog receipt',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the roster has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the roster row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no roster row cull action to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await office.getByRole('button', { name: /cull/i }).first().click();
  });
});
