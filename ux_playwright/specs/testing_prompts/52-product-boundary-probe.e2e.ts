import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Product-boundary probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Planning desk with an Orchard card, a
 * Fish pond card, a Field setup refuge section and a Calibration drawer. Each
 * shows either an engine value, a catalog value or an honest "not decided yet"
 * state with the seam's name and the reason. A "Try an invented value" control
 * lets the student attempt a substitution and see it refused.
 */
const prompt = loadPrompt('testing_prompts/52-product-boundary-probe.md');

/** The Perennials desk is the nearest orchard surface in Guided Farm. */
async function openPerennials(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Perennials');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Block hub')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The perennial path never returns an arbitrary years-to-bearing value.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: when a block exists the harvest button reason hard-codes "first fruit in year 4 or later" instead of an undecided horizon, and no Orchard card asks for years to bearing',
    );
    await expect(office.getByText(/years to bearing.*not decided/i)).toBeVisible();
  });

  test('The fish price comes only from the catalog, with no engine fallback.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Fish pond card and no catalog-authority panel, so fish price provenance is never shown',
    );
    await expect(office.getByText(/catalog price/i)).toBeVisible();
  });

  test('Refuge acres earn no opportunity credit and stay advisory.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: the perennial desk has no refuge section and shows no advisory status or zero opportunity credit',
    );
    await expect(office.getByText(/opportunity credit.*0|advisory/i)).toBeVisible();
  });

  test('Every unavailable seam returns a specific code or a documented absence.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no seam can be requested from this desk, so no specific refusal code or documented absence is returned',
    );
    await expect(office.getByText(/seam.*code|refusal code/i)).toBeVisible();
  });

  test('Any doc claim of an implemented constant is checked against the seam state.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no doc-versus-code comparison exists in Guided Farm, and the desk links no design doc to a seam state',
    );
    await expect(office.getByText(/doc.*seam|seam.*doc/i)).toBeVisible();
  });

  test('No undecided constant ever renders as a number, a dash or a greyed placeholder; it reads "not decided" with its owner and reason.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "not decided" state with an owner and reason; the desk either omits the constant or prints a concrete year horizon',
    );
    await expect(office.getByText(/not decided yet/i)).toBeVisible();
  });

  test('The substitution field is bounded, unit-labelled and never pre-filled with a guess.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no substitution field to bound, label with a unit or leave empty',
    );
    await expect(office.getByLabel(/years to bearing/i)).toHaveValue('');
  });

  test('The refusal receipt stays on the desk with the code, the seam and "nothing was written".', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no refusal can be triggered and no receipt with a code, seam and "nothing was written" is rendered',
    );
    await expect(office.getByText(/nothing was written/i)).toBeVisible();
  });

  test('At 360 px the decision cards do not overflow, and the Calibration drawer closes on Escape with focus returned.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Calibration drawer and no decision cards; only the Perennials desk can be checked at 360 px',
    );
    await expect(office.getByText(/Calibration/)).toBeVisible();
  });

  test('A test asserts the fish price comes from the catalog and that an invented bearing age is refused.', async ({
    page,
  }) => {
    const office = await openPerennials(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no fish price authority is displayed and no invented bearing age can be entered or refused',
    );
    await expect(office.getByText(/engine fallback is removed/i)).toBeVisible();
  });
});
