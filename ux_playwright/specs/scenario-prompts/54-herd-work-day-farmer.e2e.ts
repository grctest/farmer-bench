import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Herd-work-day farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Muster Yard screen with
 * Sessions, Weigh, Drench, Fridge, Condition and History tabs; a session queue
 * card; suggestion cards ("FEC is high in Mob 3 - drench day suggested");
 * journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/54-herd-work-day-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A session shows its kind, price, day and queue status before and after booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no session queue card - no kind, price, day or booked/active/done status is shown',
    );
    await expect(office.getByRole('region', { name: 'Sessions' })).toBeVisible();
  });

  test('Weighing updates the average from the engine and labels the sample size.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no weigh session readout - no engine average and no sample size is labelled',
    );
    await expect(office.getByText(/sample size/i)).toBeVisible();
  });

  test('A drench shows the FEC evidence, the product gate, the withdrawal and the resistance change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Herd page' }).click();
    await office.getByRole('tab', { name: 'Health' }).click();
    // Withdrawal clocks really are on the health tab...
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    // ...but no drench decision card shows FEC, product gate or resistance.
    test.fail(
      true,
      'gap: the health tab has withdrawal clocks only - no drench card with FEC evidence, product approval gate or resistance before/after',
    );
    await expect(office.getByRole('region', { name: 'Drench' })).toBeVisible();
  });

  test('A drench without FEC is labeled as a blind decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no drench decision surface exists, so a missing FEC is never labelled as a blind decision',
    );
    await expect(office.getByText(/blind/i)).toBeVisible();
  });

  test('The fridge shows temperature, excursion time, efficacy and the power action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no fridge card with temperature, excursion minutes, efficacy and a service-power action',
    );
    await expect(office.getByRole('region', { name: 'Fridge' })).toBeVisible();
  });

  test('A charge without a queued session is surfaced, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no session card reconciles a charge against the queue, so a charged-but-unqueued session is never surfaced',
    );
    await expect(office.getByText(/charged, not queued/i)).toBeVisible();
  });

  test('Withdrawal propagates to every sale outlet.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Herd page' }).click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: withdrawal is a clock inside the health tab; no sale outlet is shown as blocked by it',
    );
    await expect(office.getByText(/every outlet|all outlets/i)).toBeVisible();
  });

  test('Herds, session kinds and products are pickers; no raw id or tool name appears on the Muster Yard.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Muster Yard with herd, session-kind or product pickers, and records are addressed by raw engine ids',
    );
    await expect(
      office.getByRole('combobox', { name: /^Product$/ }),
    ).toBeVisible();
  });

  test('Session day is bounded and the price is shown before booking, and the card states whether it queues a work order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no booking form with a bounded day, a shown price, or a statement of whether it queues a work order',
    );
    await expect(
      office.getByRole('spinbutton', { name: /session day/i }),
    ).toBeVisible();
  });

  test('The weigh average is engine-provided and read-only, labelled with the sample size - no weight input.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no weigh card at all - no engine average, no sample size and no settled-for-this-session label',
    );
    await expect(office.getByText(/settled for this session/i)).toBeVisible();
  });

  test('A drench shows FEC evidence (or "blind"), withdrawal and resistance before/after, and a charge without a queued session is surfaced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no drench receipt combines FEC evidence, withdrawal, resistance before/after and the queue state',
    );
    await expect(
      office.getByRole('region', { name: 'Drench receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the charge-without-queue surface.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: nothing distinguishes a charge from a queued session, so there is no charge-without-queue surface to name',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/charged, not queued/i),
    ).toBeVisible();
  });
});
