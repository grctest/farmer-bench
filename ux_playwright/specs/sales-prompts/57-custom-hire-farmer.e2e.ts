import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Custom hire services - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Custom hire" card under Services; an
 * offer publisher; a job board; a job calendar; a settlement ticket; a
 * standing card.
 */
const prompt = loadPrompt('sales-prompts/57-custom-hire-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can publish an offer, book a job and settle income without JSON.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no offer publisher or job board; the Contractors desk only lists contractor bookings',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /publish (an )?offer/i }),
    ).toBeVisible();
  });

  test('Settlement is tied to a published offer; the player cannot type an arbitrary amount.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settle action reading "Settle at the published rate"; the income tool has no offer linkage or read-only rate',
    );
    await startFarm(page);
    await openAction(page, 'record-side-income');
    await expect(page.getByText(/settle at the published rate/i)).toBeVisible();
  });

  test('The margin breakdown is visible before accepting a job.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Accept a custom job dialog has no rate/fuel/labour/wear/net margin breakdown.',
    );
    await startFarm(page);
    const action = await openAction(page, 'accept-job');
    await expect(action.getByText(/margin/i)).toBeVisible();
    await expect(action.getByText(/net/i)).toBeVisible();
  });

  test('Phase caps are enforced and explained at the moment they bind.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no phase-cap meter ("$X of $Y settled") or reset-day explanation is rendered.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/this phase:/i)).toBeVisible();
  });

  test('A late job debits cash or standing and explains both effects.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no late-liability line or standing delta on a job, and no deadline countdown.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/late/i).first()).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('Standing changes are visible with their causes.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no standing card with a trend and reasons such as completed or late jobs.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/completed \d+ jobs? on time/i)).toBeVisible();
  });

  test('Cancelling shows the penalty before confirmation.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no cancel-job preview with a penalty amount before confirmation.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/penalty/i).first()).toBeVisible();
  });

  test('A rejected settlement leaves cash unchanged and names the reason.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a rejected settlement shows an engine code, not a plain reason plus an unchanged-cash statement.',
    );
    await startFarm(page);
    await openAction(page, 'record-side-income');
    await expect(page.getByText(/nothing changed|no income was posted/i)).toBeVisible();
  });

  test('No machine id, job id or tool name appears on the board or job detail; machines and crews are picked from named lists.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: contractor records print raw ids and there is no job board with named machine/crew pickers.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The rate is bounded and dollar-labelled, the margin estimate is labelled as such, and Settle offers no editable amount.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no rate field with a neighbour band, and the margin is not labelled an estimate anywhere.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/\/acre/i).first()).toBeVisible();
  });

  test('The booking Review shows rate, margin estimate, capacity, phase cap remaining and late liability before acceptance.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the booking Review shows none of capacity, phase-cap remaining or late liability.',
    );
    await startFarm(page);
    const action = await openAction(page, 'accept-job');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/phase cap/i)).toBeVisible();
    await expect(action.getByText(/late liability/i)).toBeVisible();
  });

  test('Settlement ends in an in-dialog receipt that reconciles to the phase cap meter and standing card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement receipt with gross/costs/net, standing delta and phase-cap after.',
    );
    await startFarm(page);
    await openAction(page, 'record-side-income');
    await expect(page.getByText(/standing/i).first()).toBeVisible();
    await expect(page.getByText(/phase cap/i)).toBeVisible();
  });

  test('The booking and settlement flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no booking dialog with the offer/booking controls to keyboard through.',
    );
    await startFarm(page);
    await openOffice(page, 'Contractors');
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('button', { name: /book/i })
        .first(),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
