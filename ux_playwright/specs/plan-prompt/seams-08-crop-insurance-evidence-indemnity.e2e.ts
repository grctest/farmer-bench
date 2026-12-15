import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Crop insurance evidence to indemnity chain - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Insurance card in the plan queue with
 * policy status and the premium due day; a loss event banner with the 72-hour
 * notice countdown; a claim checklist; an indemnity calendar marker at day 365.
 *
 * Analysis (Partially supported): the Money desk lists policies with coverage,
 * premium, deductible, expiry, claim status, APH, an estimated indemnity and
 * appeal days left, and a three-step claim wizard plus a prevented-planting
 * action exist; but the wizard cannot reach `report_crop_loss` (it is not in
 * the action catalog), and there is no loss banner with a 72-hour countdown, no
 * document checklist or readiness state, no denial reason card, no
 * prevented-planting dedupe warning and no appeal panel.
 */
const prompt = loadPrompt('plan-prompt/seams-08-crop-insurance-evidence-indemnity.md');

/** Open the Money desk and the guided claim wizard. */
async function openClaim(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Guided claim' }),
  ).toBeVisible();
  await office.getByRole('button', { name: 'Guided claim' }).click();
  await expect(
    office.getByRole('heading', { name: 'Insurance claim' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can report a loss, file documents and see readiness without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    await expect(
      office.getByText('Pick the policy covering the loss.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard picks a policy and acres, but there is no loss report, no document filing and no readiness checklist - report_crop_loss is not in the action catalog, so "Open claim form" can open the wrong tool',
    );
    await expect(office.getByText(/Report loss/i).first()).toBeVisible();
  });

  test('APH, coverage and premium are shown from the policy, not entered in the claim.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    await expect(
      office.getByText('Pick the policy covering the loss.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the policy step lists id, label and status only - APH is shown nowhere in the wizard and coverage and premium only appear in the Review preview after a policy is chosen',
    );
    await expect(office.getByText(/APH/).first()).toBeVisible();
  });

  test('The 72-hour notice window and the day-365 settlement are visible at the right moments.', async ({
    page,
  }) => {
    await startFarm(page);
    await openClaim(page);
    test.fail(
      true,
      'gap: neither the 72-hour notice countdown nor the day-365 settlement marker is rendered on the claim wizard or the Money desk - the only deadline warnings are policy fields within 14 days',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/72-hour/i).first()).toBeVisible();
    await expect(office.getByText(/day 365/i).first()).toBeVisible();
  });

  test('A missing document produces a specific denial and an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    test.fail(
      true,
      'gap: claimReadiness returns a reason in the engine but no document checklist, denial reason card or enabling action is surfaced',
    );
    await expect(office.getByText(/missing document/i).first()).toBeVisible();
  });

  test('Prevented planting and crop loss cannot double-pay the same event.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    test.fail(
      true,
      'gap: the wizard has no prevented-planting path and no shared per-event key warning, so a double payment cannot be seen or refused - the combined recovery figure is invisible',
    );
    await expect(
      office.getByText(/prevented planting/i).first(),
    ).toBeVisible();
  });

  test('Exactly one indemnity posts, survives the year boundary and appears in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    test.fail(
      true,
      'gap: no indemnity can post from the guided wizard, so its single posting, year-boundary carry and NAV line are not observable',
    );
    await expect(office.getByText(/indemnity/i).first()).toBeVisible();
  });

  test('The appeal path shows its deadline and possible outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies').first()).toBeVisible();
    test.fail(
      true,
      'gap: no appeal panel exists - appealDaysLeft appears only as a field in a selected policy drawer, appeal_insurance_denial is not catalogued, and the possible outcomes are never listed',
    );
    await expect(office.getByText(/possible outcomes/i)).toBeVisible();
  });

  test('A cancelled or lapsed policy cannot pay, and cancelling after a claim is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no cancel or renew control on the policy surface, so neither the lapsed-policy refusal nor the cancel-after-claim refusal is shown',
    );
    await expect(
      office.getByText(/not active on the loss day/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or claim id appears on the policy, claim or appeal surface; the claim is named by field and event.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    test.fail(
      true,
      'gap: the policy picker prints the policy id in mono and the wizard names the raw action label; no field-and-event claim name is ever shown',
    );
    await expect(
      office.getByText(/field .*event|event .*field/i).first(),
    ).toBeVisible();
  });

  test('The claim amount is labelled as an estimate until the day-365 receipt; a missing value is not shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    test.fail(
      true,
      'gap: the only estimate label is the Review preview line ("Indemnity ... estimate"), which exists only after a policy is chosen; there is no day-365 receipt and no explicit missing-value state',
    );
    await expect(office.getByText(/not yet calculated/i)).toBeVisible();
  });

  test('The loss field is a picker of insured fields and the document kind is a picker of the required list.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    await expect(
      office.getByText('Pick the policy covering the loss.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the policy is a list of buttons, no insured-field picker exists, and there is no document-kind picker from the required list',
    );
    await expect(
      office.getByRole('combobox', { name: /document/i }),
    ).toBeVisible();
  });

  test('Readiness, the 72-hour countdown and the appeal deadline are visible before the player commits to each step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaim(page);
    await expect(office.getByText(/Policy/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the wizard shows no readiness meter, no 72-hour countdown and no appeal deadline before a step is submitted',
    );
    await expect(office.getByText(/ready for consideration/i)).toBeVisible();
  });

  test('A test names the dedupe behaviour: prevented planting and crop loss on the same event produce one payment and a visible refusal on the second.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies').first()).toBeVisible();
    test.fail(
      true,
      'gap: no prevented-planting claim and no crop-loss claim can be filed from the UI, so the shared key and the second-payment refusal have no surface',
    );
    await expect(
      office.getByText(/already exists for this event/i).first(),
    ).toBeVisible();
  });
});
