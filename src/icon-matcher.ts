import type { ExternalLinksIconSettings, IconItem } from './types';
import { ICON_CATEGORIES, DEFAULT_SETTINGS } from './constants';

interface IconCache {
	icons: IconItem[];
	/**
	 * Lowercased match targets for url icons, keyed by icon object identity
	 * (NOT id — custom icons may intentionally share an id with a builtin
	 * icon via the override mechanism). Built once per settings version.
	 */
	urlPatterns: WeakMap<IconItem, string[]>;
}

let iconCache: IconCache | null = null;
let cachedVersion: number = -1;

export interface MatchContext {
	hrefLower: string;
	isExternal: boolean;
	isInternal: boolean;
	fancyUrlScheme: boolean;
	fancyWebLink: boolean;
	fancyObsidianWeb: boolean;
	fancyAdvancedUri: boolean;
	obsidianNoteMode: 'none' | 'internal' | 'external' | 'both';
	isNoteLink: boolean;
}

/**
 * 提取链接目标的文件扩展名（小写、不带点），无扩展名返回 ''。
 * 兼容 `[[note|alias]]`、`[[note#heading]]`、`[text](path/file.md)` 及 URL 编码路径。
 */
function getLinkExtension(href: string): string {
	let h = href.split('|')[0].split('#')[0];
	// 只有含 % 才可能是 URL 编码；纯 ASCII 路径直接跳过解码
	if (h.indexOf('%') >= 0) {
		try { h = decodeURIComponent(h); } catch { /* keep raw on malformed encoding */ }
	}
	const lastSlash = Math.max(h.lastIndexOf('/'), h.lastIndexOf('\\'));
	const file = lastSlash >= 0 ? h.slice(lastSlash + 1) : h;
	const dot = file.lastIndexOf('.');
	if (dot <= 0 || dot === file.length - 1) return '';
	return file.slice(dot + 1).toLowerCase();
}

/**
 * 判断内部链接是否指向 Obsidian 原生文档（无扩展名的 wikilink、md 或 canvas 文件）。
 * 以 `/` 结尾的是文件夹链接（Folder Links 插件约定，如 `[[MyFolder/]]`），不算文档，不显示图标。
 */
function isNoteHref(href: string): boolean {
	if (href.split('|')[0].endsWith('/')) return false;
	const ext = getLinkExtension(href);
	return ext === '' || ext === 'md' || ext === 'canvas';
}

export function getMatchContext(
	href: string,
	isExternal: boolean,
	isInternal: boolean,
	settings: ExternalLinksIconSettings
): MatchContext {
	const fancyUrlScheme = settings.fancyUrlScheme;
	const fancyWebLink = settings.fancyWebLink;
	const fancyObsidianWeb = settings.fancyObsidianWebLink;
	const fancyAdvancedUri = settings.fancyAdvancedUriLink;
	const obsidianNoteMode = settings.fancyObsidianNoteLink;
	const isNoteLink = isInternal && isNoteHref(href);
	return {
		hrefLower: href.toLowerCase(),
		isExternal,
		isInternal,
		fancyUrlScheme,
		fancyWebLink,
		fancyObsidianWeb,
		fancyAdvancedUri,
		obsidianNoteMode,
		isNoteLink
	};
}

function matchSpecialIcon(icon: IconItem, ctx: MatchContext): boolean | null {
	const hrefLower = ctx.hrefLower;

	switch (icon.id) {
		case 'obsidianweb': {
			if (!ctx.fancyObsidianWeb) return false;
			if (!ctx.isExternal) return false;
			if (!hrefLower.startsWith('https://')) return false;
			return hrefLower.indexOf('obsidian.md') !== -1;
		}
		case 'obsidiannote': {
			if (ctx.obsidianNoteMode === 'none') return false;
			if (ctx.isInternal) {
				// 只匹配原生文档（笔记/canvas）链接；指向图片等附件的内部链接不显示图标
				if (!ctx.isNoteLink) return false;
				return ctx.obsidianNoteMode === 'internal' || ctx.obsidianNoteMode === 'both';
			}
			if (ctx.isExternal && (ctx.obsidianNoteMode === 'external' || ctx.obsidianNoteMode === 'both')) {
				if (!hrefLower.startsWith('obsidian://')) return false;
				const isAdvSetting = hrefLower.startsWith('obsidian://adv-uri') && hrefLower.indexOf('settingid') !== -1;
				return !isAdvSetting;
			}
			return false;
		}
		case 'advancedurisetting': {
			if (!ctx.fancyAdvancedUri) return false;
			if (!ctx.isExternal) return false;
			if (!hrefLower.startsWith('obsidian://adv-uri')) return false;
			return hrefLower.indexOf('settingid') !== -1;
		}
		default:
			return null;
	}
}

function matchGenericIcon(icon: IconItem, ctx: MatchContext, urlPatterns: WeakMap<IconItem, string[]>): boolean {
	const hrefLower = ctx.hrefLower;

	if (icon.linkType === 'scheme') {
		if (!ctx.fancyUrlScheme) return false;
		if (!ctx.isExternal) return false;
		const idx = hrefLower.indexOf('://');
		if (idx <= 0) return false;
		const scheme = hrefLower.slice(0, idx);
		const expected = (icon.target.length > 0 ? icon.target[0] : (icon.name ?? icon.id) || '').toLowerCase();
		if (!expected) return false;
		return scheme === expected;
	}

	if (icon.linkType === 'url') {
		if (!ctx.fancyWebLink) return false;
		if (!ctx.isExternal) return false;
		if (!hrefLower.startsWith('http://') && !hrefLower.startsWith('https://')) return false;
		const patterns = urlPatterns.get(icon) ?? [];
		return patterns.some(p => p && hrefLower.indexOf(p) !== -1);
	}

	return false;
}

export function iconMatchesContext(icon: IconItem, ctx: MatchContext, urlPatterns: WeakMap<IconItem, string[]>): boolean {
	if (!ctx.isExternal && !ctx.isInternal) return false;
	const special = matchSpecialIcon(icon, ctx);
	if (special !== null) return special;
	return matchGenericIcon(icon, ctx, urlPatterns);
}

export function getSortedIcons(icons: Record<string, IconItem>): IconItem[] {
	return Object.values(icons).sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function getUrlTarget(icon: IconItem): string {
	const targets = icon.target.length > 0 ? icon.target : [(icon.name ?? icon.id) || ''];
	return targets.reduce((a, b) => b.length > a.length ? b : a, '').toLowerCase();
}

function getIconCache(settings: ExternalLinksIconSettings, settingsVersion: number): IconCache {
	if (iconCache !== null && cachedVersion === settingsVersion) {
		return iconCache;
	}

	const customIcons = getSortedIcons(settings.customIcons || {});
	const customUrl = customIcons.filter(i => i.linkType === 'url');
	const builtinUrl = getBuiltinIconsByOrder('url');
	const builtinScheme = getBuiltinIconsByOrder('scheme');
	const customScheme = customIcons.filter(i => i.linkType === 'scheme');

	// URL: custom first, then builtin, sorted by target length descending (most specific first)
	const urlIcons = [...customUrl, ...builtinUrl].sort((a, b) => {
		return getUrlTarget(b).length - getUrlTarget(a).length;
	});

	// Precompute lowercase targets so per-link matching does no allocation.
	// Keyed by object identity: two icons sharing an id (custom override of a
	// builtin) must keep their own targets.
	const urlPatterns = new WeakMap<IconItem, string[]>();
	for (const icon of urlIcons) {
		const targets = icon.target.length > 0 ? icon.target : [(icon.name ?? icon.id) || ''];
		urlPatterns.set(icon, targets.map(p => p.toLowerCase()));
	}

	// Scheme: custom first, then builtin — custom icons take priority over
	// builtin icons for the same scheme (override semantics), mirroring the
	// custom-first URL ordering.
	const schemeIcons = [...customScheme, ...builtinScheme];

	iconCache = { icons: [...urlIcons, ...schemeIcons], urlPatterns };
	cachedVersion = settingsVersion;
	return iconCache;
}

export function getAllIconsSorted(settings: ExternalLinksIconSettings, settingsVersion: number = 0): IconItem[] {
	return getIconCache(settings, settingsVersion).icons;
}

function getBuiltinIconsByOrder(linkType: 'url' | 'scheme'): IconItem[] {
	const keys = linkType === 'url' ? ICON_CATEGORIES.WEB : ICON_CATEGORIES.URL_SCHEME;
	const icons = DEFAULT_SETTINGS.icons || {};
	return keys.map(key => icons[key]).filter(Boolean);
}

/**
 * Reset the module-level sorted-icons cache. Called on plugin unload so a
 * re-enable (settingsVersion restarting at 0) cannot hit a stale cache
 * built from the previous session's IconItem objects.
 */
export function resetIconMatcherCache(): void {
	iconCache = null;
	cachedVersion = -1;
}

export function matchIcon(
	href: string,
	isExternal: boolean,
	isInternal: boolean,
	settings: ExternalLinksIconSettings,
	settingsVersion: number = 0
): IconItem | null {
	const ctx = getMatchContext(href, isExternal, isInternal, settings);
	const cache = getIconCache(settings, settingsVersion);
	if (!cache.icons.length) return null;

	for (const icon of cache.icons) {
		if (iconMatchesContext(icon, ctx, cache.urlPatterns)) {
			return icon;
		}
	}
	return null;
}
