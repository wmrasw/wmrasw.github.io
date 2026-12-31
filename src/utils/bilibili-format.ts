/**
 * B 站名片的计数格式化。服务端快照与客户端刷新共用，保证状态切换前后格式一致。
 */
export function formatBilibiliCount(value: number, language?: string): string {
	const count = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
	if (!language) return String(count);

	// siteConfig.lang 形如 zh_CN；Intl 需要 BCP 47 的连字符写法。
	const locale = language.replace(/_/g, "-");
	try {
		return new Intl.NumberFormat(locale, {
			notation: "compact",
			maximumFractionDigits: 1,
		}).format(count);
	} catch {
		return String(count);
	}
}
