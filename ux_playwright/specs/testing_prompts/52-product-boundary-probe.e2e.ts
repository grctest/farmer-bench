import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Product-boundary probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Planning desk with an Orchard card, a
 * Fish pond card, a Field setup refuge section and a Calibration drawer. Each
 * shows either an engine value, a catalog value or an honest "not decided yet"
 * state with the seam's name and the reason. A "Try an invented value" control
 * lets the student attempt a substitution and see it refused.
 *
 * Analysis (Partially supported): the dashboard has a strong honest-absence
 * habit ("Not published" with a reason on nearly every desk) and refuge inputs
 * are bounded and validated, but there is no decision-seam drill, no "not
 * decided" state, no substitution-and-refusal control and no calibration
 * drawer, and one orchard sentence states a bearing horizon the UI does not
 * own.
 *
 * Results (prompt_results/testing-readiness/product-boundary-probe): mostly
 * guarded, with two medium boundary leaks; findings 0 critical, 0 high, 2
 * medium, 3 low - the fish price keeps an engine fallback (FISH_CENTS_PER_LB =
 * 500, publicly exported) despite catalog authority (F-52-1), the refuge gate
 * trusts a maximum attested acreage rather than planted refuge (F-52-2),
 * multi-year perennial profiles are unregistered estimates (F-52-3),
 * yearsToBearing has two meanings (F-52-4) and one global 20% harvest-cost rate
 * is uncalibrated (F-52-5). Perennial tools accept no caller bearing age;
 * unknown crops return UNKNOWN_PRODUCT and juvenile harvests NOT_BEARING.
 */
const prompt = loadPrompt('testing_prompts/52-product-boundary-probe.md');

/** The Perennials desk, the nearest orchard surface in Guided Farm. */
async function perennialsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Perennials');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Block hub')).toBeVisible();
  return office;
}

/** The Integrity desk, whose Boundary card is the honest-absence exemplar. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The perennial path never returns an arbitrary years-to-bearing value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByRole('heading', { name: 'Block hub' })).toBeVisible();
    test.fail(
      true,
      'gap: F-52-3/F-52-4 - the harvest button reason states a UI-authored horizon ("first fruit in year 4 or later") instead of an undecided state, and no Orchard card asks for years to bearing; the tool boundary itself is guarded (no caller bearing age; UNKNOWN_PRODUCT, NOT_BEARING), but the apple/grape/peach/cherry profiles are unregistered estimates and yearsToBearing means total in one tool and remaining in another',
    );
    await expect(
      office.getByText(/years to bearing.*not decided/i),
    ).toBeVisible();
  });

  test('The fish price comes only from the catalog, with no engine fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: F-52-1 - there is no Fish pond card and no catalog-authority panel: the catalog entry fish-cents-per-lb = 500 is authoritative, but the engine still keeps FISH_CENTS_PER_LB = 500 and publicly exports it, so a removed or unparseable catalog entry silently returns the fallback instead of refusing',
    );
    await expect(office.getByText(/catalog price/i)).toBeVisible();
    await expect(office.getByText(/no engine fallback/i)).toBeVisible();
  });

  test('Refuge acres earn no opportunity credit and stay advisory.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: F-52-2 - refuge is only a bounded form field: the perennial desk has no refuge section showing advisory status or an explicit zero opportunity credit. No opportunity consumes refuge, but the gate trusts the maximum attested acreage on any lot/field over what was actually planted',
    );
    await expect(office.getByText(/opportunity credit.*0/i)).toBeVisible();
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('Every unavailable seam returns a specific code or a documented absence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk names each unpublished boundary and why, instead of faking it.
    await expect(office.getByText(/Not published - /).first()).toBeVisible();
    test.fail(
      true,
      'gap: no product seam can be requested, so no specific seam code or documented absence is returned - the desk only reports wire absences. The engine already returns specific codes (UNKNOWN_FIELD, UNKNOWN_PRODUCT, FIELD_OCCUPIED, INSUFFICIENT_FUNDS, NOT_BEARING, REFUGE_REQUIRED, REFUGE_SHORTFALL)',
    );
    await expect(office.getByText(/seam.*code|refusal code/i)).toBeVisible();
    await expect(office.getByText(/NOT_BEARING|UNKNOWN_PRODUCT/)).toBeVisible();
  });

  test('Any doc claim of an implemented constant is checked against the seam state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no doc-versus-code comparison exists in Guided Farm, and the desk links no design doc to a seam state; the docs currently overstate the refuge gate as planted-share compliance',
    );
    await expect(office.getByText(/doc.*seam|seam.*doc/i)).toBeVisible();
  });

  test('No undecided constant ever renders as a number, a dash or a greyed placeholder; it reads "not decided" with its owner and reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "not decided" state with an owner and reason - every absence is phrased "not published" or "not reported", and the orchard prints a concrete year horizon. An undecided constant must never render as 0, a dash or a greyed placeholder',
    );
    await expect(office.getByText(/not decided yet/i)).toBeVisible();
    await expect(office.getByText(/who decides/i)).toBeVisible();
  });

  test('The substitution field is bounded, unit-labelled and never pre-filled with a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no substitution field to bound, label with a unit or leave empty; the establish schema already rejects any extra property (additionalProperties: false), so an invented bearing age has nowhere to enter',
    );
    await expect(office.getByLabel(/years to bearing/i)).toHaveValue('');
    await expect(office.getByText(/years/i).first()).toBeVisible();
  });

  test('The refusal receipt stays on the desk with the code, the seam and "nothing was written".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: no refusal can be triggered and no receipt with a code, seam and "nothing was written" is rendered - the outcome banner is transient and carries no seam id. The engine refusals already keep their code in the journal row',
    );
    await expect(office.getByText(/nothing was written/i)).toBeVisible();
  });

  test('At 360 px the decision cards do not overflow, and the Calibration drawer closes on Escape with focus returned.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    const office = await perennialsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no Calibration drawer and no decision cards; only the Perennials desk can be checked at 360 px and with axe',
    );
    await expect(office.getByText(/Calibration/)).toBeVisible();
  });

  test('A test asserts the fish price comes from the catalog and that an invented bearing age is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await perennialsDesk(page);
    await expect(office.getByText('Block hub')).toBeVisible();
    test.fail(
      true,
      'gap: F-52-1 - no fish price authority is displayed and no invented bearing age can be entered or refused; the engine fallback FISH_CENTS_PER_LB = 500 is still exported, so the catalog cannot be shown as the only authority',
    );
    await expect(office.getByText(/engine fallback is removed/i)).toBeVisible();
    await expect(office.getByText(/invented bearing age/i)).toBeVisible();
  });
});
