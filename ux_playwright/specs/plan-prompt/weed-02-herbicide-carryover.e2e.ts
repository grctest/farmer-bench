import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Herbicide carryover - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Residue` chip on field cards after a spray,
 * a Soil detail card, a planting warning in the action dialog, journal and
 * inbox.
 *
 * Analysis (Partially supported): a `Carryover` field-card chip, a carryover
 * column in the Weed screen and a real plant-back refusal at planting exist,
 * but residue is a bare number with no band or countdown, there is no Soil card
 * or crop table, the refusal is not previewed with an earliest safe date, and
 * the spray that caused it has no history list.
 *
 * Results (prompt_results/entity-readiness/weeds/herbicide-carryover): overall
 * fully functional (technical support); findings 0 critical, 0 high, 0 medium,
 * 3 low - the plant-back gate is live (WD-01 does not reproduce), with HC-01
 * (elapsed defaults to 0), HC-02 (scout omits carryover) and HC-03 (one residue,
 * two penalties).
 */
const prompt = loadPrompt('plan-prompt/weed-02-herbicide-carryover.md');

/** Open the Farm office on the Crop desk. */
async function openCropDesk(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Crop desk' })).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see residue and the earliest safe planting date without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openCropDesk(page);
    await expect(
      office.getByText(
        'Stress chips and rotation hints from the current field report.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the field report carries a bare `Carryover x residue` chip with no band word, no days and no meter, there is no Soil tab or residue card, and no earliest-safe-date line is rendered anywhere (plantBackWindow is unused)',
    );
    await expect(office.getByText(/Earliest safe planting/i)).toBeVisible();
  });

  test("The planting dialog shows the plant-back check and the crop's status before confirming.", async ({
    page,
  }) => {
    const office = await openCropDesk(page);
    await office.getByRole('button', { name: 'Guided season' }).click();
    const wizard = office.getByRole('region', { name: 'Crop season' });
    await expect(wizard).toBeVisible();
    await expect(wizard.getByText('Pick the field you want to work.')).toBeVisible();
    test.fail(
      true,
      "gap: the guided season preview reads the spray label's plant-back (labelGateInputs), not the carryover gate, so it can show a green row and still be refused by residue; no per-crop status (safe today / safe in N days / not recommended) exists",
    );
    const planting = page.getByRole('dialog', { name: /Plant/i });
    await expect(planting.getByText(/Plant-back/)).toBeVisible();
    await expect(planting.getByText(/safe (today|in \d+ days)/i)).toBeVisible();
  });

  test('A restricted planting is refused with the required days and an alternative.', async ({
    page,
  }) => {
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the plant-back refusal exists in the engine (PLANT_BACK_RESIDUE with requiredDays and enablingTool advance_one_day) but the UI shows only the code and sentence - no remaining days with an end date and no tolerant-crop alternative; results: requiredDays is 30 days per unit carryover, and HC-01 makes elapsed 0 when no spray order exists',
    );
    await expect(action.getByText(/Plant a tolerant crop/i)).toBeVisible();
    await expect(action.getByText(/Wait until day \d+/i)).toBeVisible();
  });

  test('A safe planting succeeds and is receipted.', async ({ page }) => {
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no planting receipt that confirms the plant-back check passed and records the residue at planting - the generic receipt prints only money lines; results: the same residue also cuts planting fitness (1 - 0.15 x carryover) and harvest yield (1 - 0.10 x carryover), a combined 23.5% at 1.0 (HC-03)',
    );
    await expect(page.getByText(/Planting receipt/i)).toBeVisible();
  });

  test('Residue decays visibly over days and clears the chip.', async ({
    page,
  }) => {
    const office = await openCropDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: the chip value updates each turn but shows no countdown, trend or band step, and nothing clears it - the decay is nightly engine math (organic matter included) with no player-facing countdown; results: daily decay is min(0.5, 0.02 + OM x 0.006), so a full-rate spray (0.25) falls below 0.1 in about 24 days at 3% organic matter (stage-2)',
    );
    await expect(office.getByText(/residue cleared/i)).toBeVisible();
  });

  test('The spray that caused the residue is traceable in history.', async ({
    page,
  }) => {
    const office = await openCropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray history panel links a residue to the product, date, field and cost that created it - the Records dialog is an id browser with search',
    );
    await expect(
      office.getByRole('region', { name: /Spray history/i }),
    ).toBeVisible();
  });

  test('The refusal appears in the journal and changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        {
          name: 'spray_field',
          args: { field_id: 'F-999', product_id: 'glyphosate', rate_l_ac: 1 },
        },
      ]);
      expect(outcome.ok, 'spraying a field that does not exist is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused spray spends nothing',
      ).toBe(cashBefore);
      expect(
        outcome.code,
        'the refusal carries a specific code',
      ).toBeTruthy();
    } finally {
      await stopSession(request, sessionId);
    }
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: a refused planting is not journaled with its plant-back reason - the journal only shows turn receipts, and no inbox card carries the refusal',
    );
    await expect(turns.getByText(/Plant-back not met/i)).toBeVisible();
  });

  test('No raw tool name, JSON or crop id appears on a player surface; the crop is a labelled picker and ids live only in hover titles.', async ({
    page,
  }) => {
    const office = await openCropDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: field entries lead with raw ids in mono text, and the plant form has no crop picker with labelled rows carrying plant-back status',
    );
    await expect(office.getByRole('combobox', { name: /Crop/i })).toBeVisible();
  });

  test('The planting date is bounded to the safe window, and the wait is always shown with an end date; a test names that a bare day count is never rendered alone.', async ({
    page,
  }) => {
    const action = await openAction(page, 'plant');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no bounded planting date input and no wait line with an end date - the engine gate publishes no safe day, so a bare day count can never be paired with one',
    );
    await expect(action.getByLabel(/Planting date/i)).toBeVisible();
    await expect(action.getByText(/Wait until day \d+/i)).toBeVisible();
  });

  test('A legal planting ends on a receipt with the residue at planting; a refused planting keeps its failing row and alternatives on screen.', async ({
    page,
  }) => {
    const action = await openAction(page, 'plant');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the review step is the generic preview with no plant-back row, so neither a legal-planting receipt with the residue nor a refused row with alternatives exists',
    );
    await expect(action.getByText(/Plant-back not met/i)).toBeVisible();
  });

  test('An unmeasured residue is never drawn as clear; a test names that the gate stays closed.', async ({
    page,
  }) => {
    const office = await openCropDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no residue reading surface at all, so an unmeasured field is not distinguished from a clear one and no gate exists to stay closed; results: scout_field omits the carryover that the planting gate reads (HC-02), so the surface meant to refresh the reading cannot show it',
    );
    await expect(office.getByText(/residue not measured/i)).toBeVisible();
  });

  test('At 360 px the crop table and dialog have no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    await openCropDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no crop table and no planting dialog to measure; the desk tables sit in overflow-auto wrappers',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('region', { name: /Crop table/i })).toBeVisible();
  });
});
