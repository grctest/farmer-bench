import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Routine-procedures farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Animals desk on the farmstead map; a herd
 * care card with due procedures; a skill badge and certification chip; a
 * procedure dialog; a complication follow-up card; a welfare report; a vet
 * card; a sale gate panel; suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/68-routine-procedures-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A procedure shows the species gate, the skill and certification requirement, and the per-head cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Species header' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk has no procedure dialog, so it shows no species gate, no skill/certification requirement and no per-head cost',
    );
    await expect(office.getByText(/per head/i)).toBeVisible();
  });

  test('An under-skilled rejection names the training or certification path.', async ({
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
      'gap: no under-skilled procedure rejection is surfaced on the Animals desk, so there is no training or certification path to name',
    );
    await expect(office.getByText(/training path|certification path/i)).toBeVisible();
  });

  test('A complication creates a visible follow-up with a countdown and a treatment path.', async ({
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
      'gap: the Animals desk has no complication follow-up card, countdown or treatment path for a procedure complication',
    );
    await expect(
      office.getByRole('region', { name: /follow-up/i }),
    ).toBeVisible();
  });

  test('Procedure records are bounded and the cap is explained when reached.', async ({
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
      'gap: the Animals desk never shows procedure record counts or a cap explanation',
    );
    await expect(
      office.getByText(/maximum procedure records|procedure cap|cap reached/i),
    ).toBeVisible();
  });

  test('Withdrawal blocks the sale and links to the countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already states the block and the days remaining...
    await expect(office.getByText(/blocks this sale/i).first()).toBeVisible();
    await expect(
      office.getByText(/day(\(s\))?s? remaining/i).first(),
    ).toBeVisible();
    // ...but the block is plain text, not a link to the countdown.
    test.fail(
      true,
      'gap: the sale-block line prints the days remaining but is not a link to the withdrawal countdown',
    );
    await expect(
      office.getByRole('link', { name: /countdown|withdrawal/i }),
    ).toBeVisible();
  });

  test('The welfare report shows its drivers and the procedures that move them.', async ({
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
      'gap: the Animals desk has no welfare report region listing drivers and the procedures that would improve them',
    );
    await expect(
      office.getByRole('region', { name: /welfare report/i }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - an exact complication outcome, a future welfare index - shows an honest unavailable state.', async ({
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
      'gap: no procedure surface exists, so an unpublished complication outcome or future welfare index has no honest unavailable state to render',
    );
    await expect(office.getByText(/complication/i)).toBeVisible();
  });

  test('No raw tool name, JSON or herd/worker id appears on the procedure dialog; the operator is chosen from a labelled picker.', async ({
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
      'gap: the Animals desk has no procedure dialog with an operator picker; procedures only exist as raw action-dialog verbs',
    );
    await expect(
      office.getByRole('button', { name: /procedure/i }),
    ).toBeVisible();
  });

  test('Head count is a bounded whole number (1 to herd head), unit-labelled, defaulted to the due head, and the total cost updates from it.', async ({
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
      'gap: no procedure dialog exists with a bounded head-count stepper, a default and a running total cost',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head count/i }),
    ).toBeVisible();
  });

  test('The complication chance is labelled an estimate, and an unpublished welfare driver reads "not published", never 0.', async ({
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
      'gap: no procedure dialog shows a complication chance, and the welfare parts print raw numbers without a "not published" state',
    );
    await expect(office.getByText(/complication chance/i)).toBeVisible();
  });

  test('The review stage shows head, operator, cost, risk, withdrawal and welfare together before confirm, and the confirm ends in an in-dialog receipt.', async ({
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
      'gap: no procedure review stage or in-dialog receipt exists on the Animals desk',
    );
    await expect(
      office.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow and 44 px targets, axe has no serious/critical violations, and Escape closes with focus returned to the herd card.', async ({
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
      'gap: there is no procedure dialog to measure at 360 px, axe-scan, or close with Escape back to a herd card',
    );
    await office.getByRole('button', { name: /procedure/i }).first().click();
  });
});
