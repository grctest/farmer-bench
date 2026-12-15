import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Dead-stock and disposal farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Animals desk with a Mortality tab; a
 * deadstock card with the deadline clock; a disposal dialog; a method
 * comparison; a waste-status panel; an inspection notice; a compounding
 * ledger; suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/69-dead-stock-disposal-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every death shows its severity, deadline hours and days since death.', async ({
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
      'gap: the Animals desk has no Mortality tab or deadstock card, so a death never shows severity, deadline hours or days since death',
    );
    await expect(office.getByText(/days since death/i)).toBeVisible();
  });

  test('Each method shows its cost, availability and required resource.', async ({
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
      'gap: there is no disposal method comparison, so renderer, compost and burial rows show no cost, availability or required bedding/site',
    );
    await expect(
      office.getByRole('region', { name: /method comparison/i }),
    ).toBeVisible();
  });

  test('One disposal clears the clock and a second attempt is refused without a double charge.', async ({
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
      'gap: no disposal record or clock exists, so a second disposal cannot be refused and no double charge can be shown as avoided',
    );
    await expect(office.getByText(/already complete|double charge/i)).toBeVisible();
  });

  test('The compounding ledger states whether it is active in this ruleset and shows each fine.', async ({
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
      'gap: there is no compounding ledger on the Animals desk stating whether compounding is active in this ruleset or listing late fines',
    );
    await expect(office.getByText(/compounding/i)).toBeVisible();
  });

  test('A dead animal cannot reach any sale outlet.', async ({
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
      'gap: deadstock is not modelled on the sale gate, so the desk cannot show that a dead animal is kept out of every sale outlet',
    );
    await expect(
      office.getByText(/dead.?stock.*sale|dead.*cannot be sold/i),
    ).toBeVisible();
  });

  test('An inspection shows its finding, fine and response action.', async ({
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
      'gap: there is no waste inspection notice on the Animals desk with a finding, a fine and a response action',
    );
    await expect(
      office.getByRole('region', { name: /inspection notice/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a future pathogen outcome, a hidden inspection result - shows an honest unavailable state.', async ({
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
      'gap: no deadstock or inspection surface exists, so an unpublished pathogen outcome or hidden inspection result has no honest unavailable state',
    );
    await expect(
      office.getByRole('region', { name: /inspection/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or disposal code appears on the disposal dialog; the method is a labelled row, not a typed code.', async ({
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
      'gap: there is no disposal dialog with labelled method rows; deadstock disposal is not a guided surface at all',
    );
    await expect(
      office.getByRole('radio', { name: /renderer/i }),
    ).toBeVisible();
  });

  test('Head is a bounded whole number with its unit and default, and the cost and hours remaining update beside it.', async ({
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
      'gap: there is no disposal dialog, so no bounded head stepper, unit, default or live cost and hours beside it',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('An unavailable method is disabled with its visible reason, and an unpublished deadline reads "not published", never 0 hours.', async ({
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
      'gap: no disposal methods exist to disable with a reason, and no deadline is ever labelled "not published" instead of a number',
    );
    await expect(office.getByText(/deadline not published/i)).toBeVisible();
  });

  test('The review stage shows cost, hours remaining, pathogen risk and resource need before confirm, and the confirm ends in an in-dialog receipt.', async ({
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
      'gap: there is no disposal review stage or in-dialog receipt restating cost, hours remaining, pathogen risk and resource need',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the method comparison has no horizontal overflow, axe is serious/critical clean, and Escape closes with focus returned to the deadstock card.', async ({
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
      'gap: there is no disposal dialog or deadstock card to measure at 360 px, axe-scan, or close with Escape and focus return',
    );
    await office.getByRole('button', { name: /dispose|deadstock/i }).first().click();
  });
});
