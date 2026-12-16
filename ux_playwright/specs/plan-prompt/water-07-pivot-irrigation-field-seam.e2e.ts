import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import type { Locator } from '@playwright/test';
import {
  createSession,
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
 * Pivot, water right and field seam - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the `Irrigate` action on a field opens the
 * pass dialog; a `Pivot` chip on the field card; a failed-pass card in the
 * inbox.
 *
 * Analysis (Partially supported): the Irrigation pass wizard already stacks
 * Machine, Water right, Field and Water service readouts with the engine's
 * first refusal and a settled season receipt, but the three checks are prose
 * lines rather than pass/blocked cards with values, the budget strip is not
 * framed read-only, zone factors are tool-only, and a refused pass leaves no
 * persistent recovery card.
 *
 * Results (prompt_results/entity-readiness/equipment/irrigation-pivot): overall
 * partially functional; findings 0 critical, 0 high, 1 medium, 4 low -
 * winterisation is field-level and not bound to the delivered pivot (PIV-F01),
 * inspection needs no owned pivot (PIV-F02) and cold-season wear is 4x
 * (PIV-F03).
 */
const prompt = loadPrompt('plan-prompt/water-07-pivot-irrigation-field-seam.md');

/** Open the Water & Energy desk and start the guided irrigation pass. */
async function openGuidedPass(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('button', { name: 'Guided irrigation' }).click();
  const wizard = office.getByRole('region', { name: 'Irrigation pass' });
  await expect(wizard).toBeVisible();
  return wizard;
}

/** Advance the pass wizard to its review step. */
async function openReview(wizard: Locator) {
  await wizard.getByRole('button', { name: 'Review' }).click();
  await wizard.getByRole('button', { name: 'Review' }).click();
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
  test('A student can complete a pass from the field card without reading JSON or a tool name.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    // The field step lists fields by id, crop, stage and acres in plain words.
    await expect(wizard.getByText('Pick the field to water.')).toBeVisible();
    await expect(wizard.getByText(/\d+ ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the guided pass opens from the Water desk, not the field card, and it ends by opening the generic action form - there is no in-wizard settled receipt',
    );
    await expect(wizard.getByText('Settled pass receipt')).toBeVisible();
  });

  test('The three checks (machine, right, field) are visible in one dialog.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await openReview(wizard);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    await expect(preview.getByText('Machine', { exact: true })).toBeVisible();
    await expect(preview.getByText('Water right', { exact: true })).toBeVisible();
    await expect(preview.getByText('Field', { exact: true })).toBeVisible();
    // But the status is prose with a tone, never the words pass or blocked.
    await expect(preview.getByText(/^(pass|blocked)$/)).toHaveCount(0);
    test.fail(
      true,
      'gap: the three checks are PreviewPanel prose lines - the status is a colour tone plus "ok ·" / "unknown ·", never the word pass or blocked, and no card carries the check\'s own value',
    );
    await expect(preview.getByText(/^(pass|blocked)$/).first()).toBeVisible();
  });

  test('A broken pivot cannot apply water, and the block names the pivot.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await openReview(wizard);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    // The machine line is a proxy: it asks whether any irrigation action is
    // available, not whether this field's pivot is healthy.
    await expect(preview.getByText('Machine', { exact: true })).toBeVisible();
    await expect(preview.getByText(/pivot [A-Za-z0-9-]+ ·/)).toHaveCount(0);
    test.fail(
      true,
      'gap: the Machine check is a proxy for action availability - it names no pivot, shows no condition or uniformity, and offers no Service or Inspect; a broken pivot is not a distinct blocked state; results: PIV-F02 lets inspect_pivot meter and service a field with no owned pivot (the pivot state lives on the field, not the machine)',
    );
    await expect(
      wizard.getByRole('button', { name: /Service pivot/i }),
    ).toBeVisible();
  });

  test('A saturated or below-wilting field is refused with a next action.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await openReview(wizard);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    // The field check is only the trafficability boolean.
    await expect(preview.getByText(/ok · F-|not trafficable/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field check is a trafficability boolean - saturated and below-wilting are engine gates whose probe numbers (waterMm, field capacity, wilting point) are not projected, so no refusal can quote them or offer a next action',
    );
    await expect(wizard.getByText(/saturated|wilting point/i)).toBeVisible();
    await expect(
      wizard.getByRole('button', { name: /^(Wait|Check drainage)/ }),
    ).toBeVisible();
  });

  test('The budget strip is clearly read-only.', async ({ page }) => {
    const wizard = await openGuidedPass(page);
    await openReview(wizard);
    await expect(wizard.getByText('Water budget')).toBeVisible();
    // It is plain text with no lock affordance and no renewal pointer.
    await expect(wizard.locator('svg.lucide-lock')).toHaveCount(0);
    test.fail(
      true,
      'gap: the budget strip is an unstyled readout in the preview footer with no lock icon and no sentence saying the right is renewed in the Water desk',
    );
    await expect(wizard.getByText(/Renewed in the Water desk/i)).toBeVisible();
    await expect(wizard.locator('svg.lucide-lock')).toBeVisible();
  });

  test('Per-zone factors are shown in the preview and the receipt and applied once.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByRole('columnheader', { name: 'Zone' })).toBeVisible();
    await expect(wizard.getByText(/Depth is uniform across zones/)).toBeVisible();
    test.fail(
      true,
      'gap: zone rows are read-only with a uniform depth - there is no Factor column or bounded factor input, and the "Settled receipt" is the crop-year aggregate (soil water per zone), not per-zone applied millimetres; results: the engine stores bounded 0.5-1.5 per-zone factors and settles each zone once (stage-06)',
    );
    await expect(
      wizard.getByRole('spinbutton', { name: /factor/i }).first(),
    ).toBeVisible();
    await expect(wizard.getByRole('columnheader', { name: 'Applied' })).toBeVisible();
  });

  test('A failed pass leaves a persistent card with the recovery action.', async ({
    page,
  }) => {
    await openGuidedPass(page);
    test.fail(
      true,
      'gap: no failed-pass card exists in the inbox or anywhere else - the wizard alert disappears with the wizard and the outcome banner collapses the failure to one generic tool button',
    );
    await expect(page.getByRole('region', { name: /Failed pass/i })).toBeVisible();
  });

  test('The pass appears in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no irrigation pass has a per-pass journal entry with its receipt yet (the wizard only shows a season aggregate), so nothing can be inspected as this pass',
    );
    await expect(turns.getByText('Irrigation pass receipt')).toBeVisible();
  });

  test('A refused pass changes nothing.', async ({ page }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'irrigate_field', args: { field_id: 'F-999', mm: 12 } },
      ]);
      expect(outcome.ok, 'irrigating a field that does not exist is refused').toBe(
        false,
      );
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused pass posts no pumping cost',
      ).toBe(cashBefore);
      expect(
        outcome.code,
        'the refusal carries a specific code',
      ).toBeTruthy();
      expect(
        after.context?.session.phase,
        'a refused pass leaves the phase unchanged',
      ).toBe(before.context?.session.phase);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or pivot/right id appears on a player surface; the budget strip shows human labels and raw ids live only in hover titles.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    // The field list already leads with the raw field id in mono text.
    await expect(wizard.locator('span.font-mono').first()).toBeVisible();
    test.fail(
      true,
      'gap: the field list and zone rows lead with raw ids in mono text, and there is no budget strip with human labels at this step',
    );
    await expect(
      wizard.getByRole('region', { name: /Budget strip/i }),
    ).toBeVisible();
  });

  test('The amount and zone factors are bounded, unit-labelled and defaulted; a test names that a capped zone total is stated, not silently truncated.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByRole('slider', { name: /Depth/i })).toBeVisible();
    await expect(
      wizard.getByRole('spinbutton', { name: 'Irrigation depth in millimetres' }),
    ).toHaveValue('12');
    test.fail(
      true,
      'gap: the depth is one 0-100 mm control applied uniformly with no deliverable bound and no binding limit; zone factors have no bounded inputs and the total is never stated as capped',
    );
    await expect(wizard.getByText(/capped/i)).toBeVisible();
    await expect(wizard.getByText(/limited by the water right/i)).toBeVisible();
  });

  test('The pass ends on a receipt stage with the settled numbers and per-zone applied; the deal line is on the confirm button.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await openReview(wizard);
    await expect(
      wizard.getByText(
        'Every figure is an estimate from the values on hand; the engine settles the real pass.',
      ),
    ).toBeVisible();
    await expect(
      wizard.getByRole('button', { name: /Open irrigation form/i }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: confirm opens the generic action form instead of settling in the wizard, and the button carries no deal line (mm, litres, kWh, cents, right left)',
    );
    await expect(
      wizard.getByRole('button', { name: /mm.*L.*kWh.*¢/ }),
    ).toBeVisible();
  });

  test('Each blocked check card states its reason in text and offers its enabling action; a test names the broken-pivot case.', async ({
    page,
  }) => {
    const wizard = await openGuidedPass(page);
    await openReview(wizard);
    test.fail(
      true,
      'gap: the Machine check is not a card with a reason sentence and an enabling action; the pivot is never named and cannot be serviced from here',
    );
    await expect(
      wizard.getByRole('button', { name: /Service pivot/i }),
    ).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean.', async ({
    page,
  }) => {
    await openGuidedPass(page);
    // The pass is a wizard section inside the Farm office dialog: the office
    // dialog is what can be measured at a phone width today.
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the pass is a wizard section inside the Farm office dialog, not its own dialog, and its Confirm is a size="sm" 28 px button below the 44 px target',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog', { name: /Irrigation pass/i }),
    ).toBeVisible();
  });
});
