import type { Page } from "@playwright/test";

/**
 * Deterministic playlist for homepage/page scans. The site's real playlist is
 * public, but tests should not depend on external Meting availability or
 * cover-image redirects.
 */
export const METING_TEST_PLAYLIST = [
	{
		id: 9901,
		name: "Remote Anime Song",
		artist: "Remote Singer",
		url: "https://example.com/remote.mp3",
		pic: "https://example.com/meting-cover.webp",
	},
];

export async function mockMetingPlaylist(page: Page): Promise<void> {
	await page.route("**/meting/**", (route) => {
		const url = new URL(route.request().url());
		if (url.searchParams.get("type") !== "playlist") {
			return route.abort();
		}
		return route.fulfill({
			status: 200,
			headers: {
				"access-control-allow-origin": "*",
				"content-type": "application/json",
			},
			body: JSON.stringify(METING_TEST_PLAYLIST),
		});
	});
	await page.route("https://example.com/meting-cover.webp", (route) =>
		route.fulfill({
			path: "public/logo/icon.webp",
			contentType: "image/webp",
		}),
	);
}
