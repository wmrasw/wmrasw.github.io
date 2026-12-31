import { formatBilibiliCount } from "./bilibili-format";

/**
 * Runtime refresh for the homepage Bilibili card.
 *
 * api.bilibili.com sends no CORS header for this site, and its JSONP response
 * is served as application/json, which Chromium blocks for cross-origin
 * scripts (ORB). We therefore read two public, credential-free profile APIs
 * in order and keep the build-time snapshot when both fail. API payloads are
 * treated as untrusted: every field is validated and rendered via textContent.
 */
const INFO_ENDPOINT = "https://bili-info-card.vercel.app/api/bilibili/user";
const PROXY_ENDPOINT = "https://bili-proxy.vercel.app/api";
const CACHE_TTL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 5_000;

interface BilibiliLiveProfile {
	name: string;
	avatar: string | null;
	sign: string;
	level: number | null;
	fans: number;
	following: number;
	likes: number | null;
}

type CacheEntry = {
	profile: BilibiliLiveProfile;
	cachedAt: number;
};

const profileCache = new Map<string, CacheEntry>();
const activeControllers = new Map<HTMLElement, AbortController>();
const avatarFallbacksBound = new WeakSet<HTMLImageElement>();
let generation = 0;

function asObject(value: unknown): Record<string, unknown> | null {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

function asText(value: unknown, maxLength: number): string | null {
	if (typeof value !== "string") return null;
	const text = value.trim();
	return text ? text.slice(0, maxLength) : null;
}

function asSignature(value: unknown): string {
	if (typeof value !== "string") return "";
	return value.trim().slice(0, 300);
}

function asCount(value: unknown): number | null {
	if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
		return null;
	}
	return Math.min(Math.trunc(value), Number.MAX_SAFE_INTEGER);
}

function asLevel(value: unknown): number | null {
	const level = asCount(value);
	return level !== null && level <= 10 ? level : null;
}

function sanitizeAvatar(value: unknown): string | null {
	if (typeof value !== "string" || !value.trim()) return null;
	try {
		const url = new URL(value);
		if (url.protocol !== "https:" && url.protocol !== "http:") return null;
		const hostname = url.hostname.toLowerCase();
		if (hostname !== "hdslb.com" && !hostname.endsWith(".hdslb.com")) {
			return null;
		}
		url.protocol = "https:";
		return url.toString();
	} catch {
		return null;
	}
}

/** Shape returned by bili-info-card (primary, smaller payload). */
function parseInfoProfile(
	data: unknown,
	mid: string,
): BilibiliLiveProfile | null {
	const root = asObject(data);
	const profile = asObject(root?.profile);
	if (!profile || String(profile.uid ?? "") !== mid) return null;

	const name = asText(profile.name, 80);
	const fans = asCount(profile.followers);
	const following = asCount(profile.following);
	if (!name || fans === null || following === null) return null;

	return {
		name,
		avatar: sanitizeAvatar(profile.avatar),
		sign: asSignature(profile.signature),
		level: asLevel(profile.level),
		fans,
		following,
		likes: asCount(profile.likes),
	};
}

/** Shape returned by bili-proxy `section=profile` (fallback). */
function parseProxyProfile(
	data: unknown,
	mid: string,
): BilibiliLiveProfile | null {
	const root = asObject(data);
	if (root?.success !== true || String(root.uid ?? "") !== mid) return null;

	const profileSection = asObject(asObject(root.sections)?.profile);
	const sectionData = asObject(profileSection?.data);
	const profile = asObject(sectionData?.profile);
	if (profileSection?.ok !== true || !profile) return null;

	const statistics = asObject(sectionData?.statistics);
	const user = asObject(root.user);
	const name = asText(profile.name ?? user?.name, 80);
	const fans = asCount(statistics?.followers) ?? asCount(user?.fans);
	const following = asCount(statistics?.following) ?? asCount(user?.attention);
	if (!name || fans === null || following === null) return null;

	return {
		name,
		avatar: sanitizeAvatar(profile.avatar) ?? sanitizeAvatar(user?.face),
		sign: asSignature(profile.sign),
		level: asLevel(profile.level),
		fans,
		following,
		likes: asCount(statistics?.likes),
	};
}

function select<T extends HTMLElement>(
	card: HTMLElement,
	selector: string,
): T | null {
	return card.querySelector<T>(selector);
}

function setStatusText(card: HTMLElement, text: string): void {
	const element = select(card, "[data-bili-status-text]");
	if (element && text && element.textContent !== text) {
		element.textContent = text;
	}
}

function setStatusTitle(card: HTMLElement, title: string): void {
	const status = select(card, "[data-bili-status]");
	if (status && title) status.title = title;
}

function setText(card: HTMLElement, selector: string, value: string): void {
	const element = select(card, selector);
	if (element) element.textContent = value;
}

function bindAvatarFallback(card: HTMLElement): void {
	const image = select<HTMLImageElement>(card, "[data-bili-avatar]");
	if (!image || avatarFallbacksBound.has(image)) return;
	avatarFallbacksBound.add(image);
	image.addEventListener("error", () => {
		const fallback = card.dataset.bilibiliAvatarFallback;
		if (!fallback || image.getAttribute("src") === fallback) return;
		image.setAttribute("src", fallback);
	});
}

function setLoadingState(card: HTMLElement): void {
	setStatusText(card, card.dataset.bilibiliSnapshotLabel ?? "");
	setStatusTitle(card, card.dataset.bilibiliSnapshotHint ?? "");
	card.dataset.bilibiliState = "loading";
}

function showSnapshotFallback(card: HTMLElement): void {
	setStatusText(card, card.dataset.bilibiliSnapshotLabel ?? "");
	setStatusTitle(card, card.dataset.bilibiliSnapshotHint ?? "");
	delete card.dataset.bilibiliFetchedAt;
	card.dataset.bilibiliState = "fallback";
}

function applyLiveProfile(
	card: HTMLElement,
	profile: BilibiliLiveProfile,
): void {
	const locale = document.documentElement.lang || undefined;
	setText(card, "[data-bili-name]", profile.name);
	setText(card, "[data-bili-fans]", formatBilibiliCount(profile.fans, locale));
	setText(
		card,
		"[data-bili-following]",
		formatBilibiliCount(profile.following, locale),
	);

	const sign = select<HTMLElement>(card, "[data-bili-sign]");
	if (sign) {
		sign.textContent = profile.sign;
		sign.hidden = !profile.sign;
	}

	const level = select<HTMLElement>(card, "[data-bili-level]");
	if (level) {
		if (profile.level === null) {
			level.hidden = true;
		} else {
			const template = card.dataset.bilibiliLevelTemplate || "LV{level}";
			level.textContent = template.replace("{level}", String(profile.level));
			level.hidden = false;
		}
	}

	const likesStat = select<HTMLElement>(card, "[data-bili-likes-stat]");
	if (likesStat) {
		if (profile.likes === null) {
			likesStat.hidden = true;
		} else {
			const likes = select<HTMLElement>(likesStat, "[data-bili-likes]");
			if (likes) {
				likes.textContent = formatBilibiliCount(profile.likes, locale);
			}
			likesStat.hidden = false;
		}
	}

	const avatar = select<HTMLImageElement>(card, "[data-bili-avatar]");
	if (avatar) {
		const altTemplate = card.dataset.bilibiliAvatarAltTemplate;
		avatar.alt = altTemplate
			? altTemplate.replace("{name}", profile.name)
			: profile.name;
		if (profile.avatar && avatar.getAttribute("src") !== profile.avatar) {
			avatar.src = profile.avatar;
		}
	}

	setStatusText(card, card.dataset.bilibiliLiveLabel ?? "");
	setStatusTitle(card, card.dataset.bilibiliLiveHint ?? "");
	card.dataset.bilibiliFetchedAt = String(Date.now());
	card.dataset.bilibiliState = "live";
}

async function fetchJson(
	url: string,
	timeoutMs: number,
	parentSignal: AbortSignal,
): Promise<unknown> {
	const controller = new AbortController();
	const timer = window.setTimeout(() => controller.abort(), timeoutMs);
	const onParentAbort = () => controller.abort();

	if (parentSignal.aborted) controller.abort();
	else parentSignal.addEventListener("abort", onParentAbort, { once: true });

	try {
		const response = await fetch(url, {
			signal: controller.signal,
			headers: { Accept: "application/json" },
			credentials: "omit",
			referrerPolicy: "no-referrer",
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return await response.json();
	} finally {
		window.clearTimeout(timer);
		parentSignal.removeEventListener("abort", onParentAbort);
	}
}

async function requestProfile(
	url: string,
	parser: (data: unknown) => BilibiliLiveProfile | null,
	signal: AbortSignal,
): Promise<BilibiliLiveProfile | null> {
	if (signal.aborted) return null;
	try {
		const data = await fetchJson(url, REQUEST_TIMEOUT_MS, signal);
		return parser(data);
	} catch {
		return null;
	}
}

async function hydrateCard(
	card: HTMLElement,
	mid: string,
	requestGeneration: number,
): Promise<void> {
	const controller = new AbortController();
	activeControllers.set(card, controller);
	setLoadingState(card);

	try {
		const infoUrl = `${INFO_ENDPOINT}/${encodeURIComponent(mid)}`;
		const proxyUrl = `${PROXY_ENDPOINT}?mid=${encodeURIComponent(mid)}&section=profile`;
		let profile = await requestProfile(
			infoUrl,
			(data) => parseInfoProfile(data, mid),
			controller.signal,
		);
		if (
			!profile &&
			!controller.signal.aborted &&
			requestGeneration === generation &&
			card.isConnected
		) {
			profile = await requestProfile(
				proxyUrl,
				(data) => parseProxyProfile(data, mid),
				controller.signal,
			);
		}
		if (
			controller.signal.aborted ||
			requestGeneration !== generation ||
			!card.isConnected
		) {
			return;
		}
		if (profile) {
			profileCache.set(mid, { profile, cachedAt: Date.now() });
			applyLiveProfile(card, profile);
			return;
		}
		showSnapshotFallback(card);
		if (import.meta.env.DEV) {
			console.warn(
				`Bilibili card: live profile unavailable for mid ${mid}; keeping the snapshot.`,
			);
		}
	} catch (error) {
		if (
			!controller.signal.aborted &&
			requestGeneration === generation &&
			card.isConnected
		) {
			showSnapshotFallback(card);
			if (import.meta.env.DEV)
				console.warn("Bilibili card refresh failed", error);
		}
	} finally {
		if (activeControllers.get(card) === controller) {
			activeControllers.delete(card);
		}
	}
}

function hydrateCardWithCache(
	card: HTMLElement,
	mid: string,
	requestGeneration: number,
): void {
	if (activeControllers.has(card)) return;

	const state = card.dataset.bilibiliState;
	const fetchedAt = Number(card.dataset.bilibiliFetchedAt ?? 0);
	if (
		state === "live" &&
		Number.isFinite(fetchedAt) &&
		Date.now() - fetchedAt < CACHE_TTL_MS
	) {
		return;
	}

	const cached = profileCache.get(mid);
	if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
		applyLiveProfile(card, cached.profile);
		return;
	}

	void hydrateCard(card, mid, requestGeneration);
}

/** Hydrates every Bilibili card inside `root` (idempotent per card). */
export function initBilibiliCards(root: ParentNode = document): void {
	const cards: HTMLElement[] = [];
	if (root instanceof HTMLElement && root.matches("[data-bilibili-card]")) {
		cards.push(root);
	}
	cards.push(...root.querySelectorAll<HTMLElement>("[data-bilibili-card]"));

	for (const card of cards) {
		const mid = card.dataset.bilibiliMid?.trim() ?? "";
		if (!/^\d+$/.test(mid)) continue;
		bindAvatarFallback(card);
		hydrateCardWithCache(card, mid, generation);
	}
}

function handleContentReplace(): void {
	generation += 1;
	for (const controller of activeControllers.values()) controller.abort();
	activeControllers.clear();
	initBilibiliCards();
}

/** Installs the persistent-shell lifecycle once and hydrates the current page. */
export function bindBilibiliCardRuntime(): void {
	if (typeof document === "undefined") return;
	if (document.documentElement.dataset.bilibiliCardRuntimeBound === "true") {
		return;
	}
	document.documentElement.dataset.bilibiliCardRuntimeBound = "true";
	document.addEventListener("swup:content:replace", handleContentReplace);
	// Coming back to a long-lived tab should refresh data that outlived the
	// in-memory cache, without polling while the page stays visible.
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible") initBilibiliCards();
	});
	initBilibiliCards();
}
