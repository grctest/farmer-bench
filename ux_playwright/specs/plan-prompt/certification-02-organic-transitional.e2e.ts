import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Transitional organic certification - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Start your organic journey this season"
 * card on the Records hub, a two-record checklist, and an audit-preparation
 * card as the window approaches.
 *
 * Analysis (Partially supported): the Certification desk lists Transitional
 * Organic in the credentials table with its 9% premium, 1,500¢/acre fee,
 * two-record count and 35% audit chance, and the application wizard can open
 * the curated apply form, but there is no dedicated card, no two-record
 * checklist with evidence, no audit panel, no journey map, no buyer
 * eligibility, and the premium that is reachable this season is never
 * distinguished from organic's carryover-only one.
 *
 * Results (prompt_results/entity-readiness/certification/organic): partially
 * functional; findings 0 critical, 0 high, 2 medium, 5 low - the transitional
 * sibling shares the organic machinery: CF-01 keeps a dead, divergent
 * transitional definition, ORG-1 mismatches the published expected-record count
 * with the sale gate, ORG-2 prorates the premium by acres over sale units,
 * ORG-3 enforces outlet eligibility only for local_csa and ORG-5 never expires
 * or renews a certification.
 */
const prompt = loadPrompt('plan-prompt/certification-02-organic-transitional.md');

/** Open the Certification desk's hub. */
async function hub(page: Page): Promise<Locator> {
  await openOffice(page, 'Certification');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Certification programs')).toBeVisible();
  return office;
}

/**
 * Open the manual Apply for certification form from the tool index - the only
 * form that can start an application today.
 */
async function applyForm(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index
    .getByRole('textbox', { name: 'Search tools' })
    .fill('Apply for certification');
  const entry = index
    .locator('ul button')
    .filter({ hasText: 'Apply for certification' })
    .first();
  await expect(entry).toBeVisible();
  await entry.click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell transitional organic apart from full organic and knows why it is reachable now.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    // Both programs are offered side by side in the form...
    const program = action.getByRole('combobox', { name: /certification/i });
    await expect(program).toContainText('USDA Organic');
    await expect(program).toContainText('Transitional Organic');
    test.fail(
      true,
      'gap: the form lists both names with no distinction, no badge and no "reachable this season" sentence - transitionYears 0 never reaches the client as an explanation; CF-01 also leaves a dead engine fallback with `crop_ids: ["*"]` that diverges from the catalog row',
    );
    await expect(action.getByText(/reachable this season/)).toBeVisible();
  });

  test('The 1,500¢/acre fee and 9% premium are shown before and after applying.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    await expect(action.getByRole('spinbutton', { name: /acres/i })).toBeVisible();
    test.fail(
      true,
      'gap: the form gathers acres but never prices them - 1,500¢ × acres is not shown before Apply, and no receipt restates the posted fee; the engine charges 1,500¢ x acres once after all gates',
    );
    await expect(action.getByText(/1,500¢\/acre x \d+ ac =/)).toBeVisible();
  });

  test('Two records with evidence are required, and missing ones block the premium with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no two-record checklist and no record form on the desk - the record count is a bare n/expected cell and the missing kind never blocks a premium with an action; ORG-1 makes the published expected count disagree with the sale gate',
    );
    await expect(office.getByText(/1 of 2/)).toBeVisible();
  });

  test('The 35% audit chance and any audit event are explained and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Related deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: the audit is a flat catalog percentage with no window, history or consequence, and no "about one in three applications" sentence or seeded-window line is rendered; the seeded schedule exists in get_certifications, and the sale audit only fires on incomplete records',
    );
    await expect(office.getByText(/about one in three/)).toBeVisible();
    await expect(office.getByText(/next audit day/i)).toBeVisible();
  });

  test('Premium appears only on eligible outlets with a reason when absent.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: there is no buyer-eligibility list and no pre-sale premium line - the premium is resolved inside the sale and reported only in the result; ORG-2 also collapses the premium by treating sale units as acres, and ORG-3 gates outlets only for local_csa',
    );
    await expect(
      office.getByRole('region', { name: 'Buyer eligibility' }),
    ).toBeVisible();
    await expect(office.getByText(/No transitional organic premium/)).toBeVisible();
  });

  test('No duplicate charge is possible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: the ALREADY_ENROLLED refusal points at the Programs desk rather than Certification, and no link to the existing certification is rendered; the engine guard itself is specific and charges nothing',
    );
    await expect(office.getByText(/already in transition/)).toBeVisible();
  });

  test('The journey toward full organic is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: no journey map exists - the slice carries no startedAt, certifiedAt or days remaining, so "now vs organic later" cannot be drawn honestly; ORG-5 means the certification never expires or renews either',
    );
    await expect(office.getByText(/Step 1 of 2/)).toBeVisible();
  });

  test('Apply and each record end in an in-dialog receipt; the fee posts once and the receipt restates records and audit chance.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the generic action receipt restates neither records nor the audit chance, and there is no record form at all; ORG-1 can also leave the sales view permanently pointing at log_certification_record',
    );
    await expect(action.getByText(/records 0 of 2/)).toBeVisible();
  });

  test('At 360 px the journey map and checklist do not overflow horizontally, controls are 44 px targets, and axe is clean with the Apply dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await applyForm(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the journey map and checklist do not exist, and the Apply and Add controls are size="sm" at 28 px, below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/Step 1 of 2/)).toBeVisible();
  });

  test('Acres are whole-numbered, bounded and defaulted in Apply, the fee is shown as `1,500¢/acre × acres` with a ¢ total, and the field comes from a list rather than a typed id.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await applyForm(page);
    // The form has a program picker and an acres number input...
    await expect(
      action.getByRole('combobox', { name: /certification/i }),
    ).toBeVisible();
    const acres = action.getByRole('spinbutton', { name: /acres/i });
    await expect(acres).toBeVisible();
    test.fail(
      true,
      'gap: acres is a bare number input (min 0, no max, no step, no default), no fee line is computed, and the field is not chosen from the farm field list; the engine bounds acres below total farm acres',
    );
    await expect(acres).toHaveAttribute('max', /\d/);
    await expect(acres).toHaveAttribute('step', '1');
    await expect(action.getByText(/× \d+ = .*¢/)).toBeVisible();
  });

  test('An ineligible buyer shows an explicit "no transitional premium" line with a reason and a link to eligible buyers - never a silently absent premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: no sale preview surface shows a premium line at all, so an ineligible buyer has neither an explicit no-premium line nor a link to eligible buyers; the premium is only in the sale result',
    );
    await expect(office.getByText(/No transitional organic premium/)).toBeVisible();
  });

  test('The 35% audit chance is labelled as a chance with the "one in three" sentence, and a suspension is never displayed as a certified status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await hub(page);
    await expect(office.getByText('Related deadlines')).toBeVisible();
    test.fail(
      true,
      'gap: no audit panel explains the 35% as a chance; a suspension has no banner and could only appear as a record field - suspension is a real status change with a compliance violation and a fine, and reinstate_certification is the recovery',
    );
    await expect(office.getByText(/about one in three/)).toBeVisible();
    await expect(office.getByText(/Suspended/)).toBeVisible();
  });
});
