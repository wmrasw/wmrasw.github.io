/**
 * 首页 B 站实时名片：构建期资料快照（纯内容）。
 *
 * 页面加载后由 `src/utils/bilibili-card.ts` 刷新；刷新失败时继续显示这里的数据。
 * 更换头像时同步替换 `public/images/bilibili-avatar.webp`，并更新下方字段即可。
 */
export interface BilibiliProfileSnapshot {
	mid: string;
	name: string;
	face: string;
	sign: string;
	level: number;
	fans: number;
	following: number;
	likes: number;
	url: string;
}

export const bilibiliProfile: BilibiliProfileSnapshot = {
	mid: "384790552",
	name: "无名人ASW",
	face: "/images/bilibili-avatar.webp",
	sign: "要素过多音游人 以大学牲份复活！个人网站 wmrasw.github.io",
	level: 6,
	fans: 819,
	following: 1643,
	likes: 26892,
	url: "https://space.bilibili.com/384790552",
};
