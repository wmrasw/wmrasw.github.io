import type { Page } from "@playwright/test";
import { githubContributions } from "../../src/data/github-contributions";

/** Synthetic live payload: the last 90 days sum to 52 across 10 active days (max 7). */
export const LIVE_CONTRIBUTIONS_SUMMARY = {
	total: 52,
	activeDays: 10,
	maxDay: 7,
} as const;

export function snapshotGithubPayload() {
	return {
		total: { lastYear: 1000 },
		contributions: githubContributions.days,
	};
}

export function liveGithubPayload() {
	const start = Date.UTC(2026, 9, 3); // 2026-10-03
	const contributions = Array.from({ length: 90 }, (_, index) => {
		const date = new Date(start + index * 86_400_000)
			.toISOString()
			.slice(0, 10);
		const count = index === 89 ? 7 : index % 10 === 0 ? 5 : 0;
		return {
			date,
			count,
			level: count === 0 ? 0 : count >= 7 ? 3 : 2,
		};
	});
	return { total: { lastYear: 1000 }, contributions };
}

export async function mockGithubContributions(
	page: Page,
	payload: unknown = snapshotGithubPayload(),
): Promise<void> {
	await page.route("https://github-contributions-api.jogruber.de/**", (route) =>
		route.fulfill({
			status: 200,
			headers: {
				"access-control-allow-origin": "*",
				"content-type": "application/json",
			},
			body: JSON.stringify(payload),
		}),
	);
}
