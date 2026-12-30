/**
 * 站点罗盘数据（本地数据源）。
 * 当前罗盘页已关闭；保留类型与空数据，之后想加常去站点时再填。
 */
export interface CompassEntry {
	label: string;
	href: string;
	note?: string;
	icon?: string;
	image?: string;
}

export interface CompassShelf {
	key: string;
	name: string;
	icon?: string;
	blurb?: string;
	entries: CompassEntry[];
}

export const compassData: CompassShelf[] = [];
