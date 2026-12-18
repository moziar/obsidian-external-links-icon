import { MarkdownView, Plugin } from 'obsidian';
import { syntaxTree } from '@codemirror/language';
import type { EditorView } from '@codemirror/view';

import { ExternalLinksIconSettings, type IconItem } from './types';
import { DEFAULT_SETTINGS } from './constants';
import { isValidSvgData, clearIconCache } from './utils';
import { resetIconMatcherCache } from './icon-matcher';
import { ExternalLinksIconSettingTab } from './settings';
import { createLivePreviewExtension } from './live-preview';
import { Scanner, IconLinkRenderChild } from './scanner';
import { setLanguage } from './lang/helper';

declare const process: { env: { NODE_ENV?: string } };

export default class ExternalLinksIcon extends Plugin {
	settings!: ExternalLinksIconSettings;
	private scanner: Scanner | null = null;
	private settingsVersion = 0;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new ExternalLinksIconSettingTab(this.app, this));

		this.registerEditorExtension(createLivePreviewExtension(() => this.settings, () => this.settingsVersion));

		if (process.env.NODE_ENV === 'development') {
			this.addCommand({
				id: 'debug-syntax-tree',
				name: 'Debug: dump syntax tree to console',
				callback: () => {
					const view = this.app.workspace.getActiveViewOfType(MarkdownView);
					if (!view) return;
					const editorView = (view.editor as unknown as { cm: EditorView }).cm;
					if (!editorView) return;

					const d = editorView.state.doc;
					const lines: string[] = ['=== Syntax Tree Debug ==='];
					const seen = new Set<string>();

					const cursor = syntaxTree(editorView.state).cursor();
					let depth = 0;

					function visit() {
						const name = cursor.name;
						if (!seen.has(name)) seen.add(name);
						const from = cursor.from;
						const to = cursor.to;
						const text = d.sliceString(from, Math.min(to, from + 60));
						const indent = '  '.repeat(depth);
						lines.push(`${indent}${name} [${from}..${to}] "${text.replace(/\n/g, '\\n')}"`);

						if (cursor.firstChild()) {
							depth++;
							visit();
							while (cursor.nextSibling()) {
								visit();
							}
							cursor.parent();
							depth--;
						}
					}

					visit();

					lines.push('', '=== All unique node names ===');
					lines.push(...Array.from(seen).sort());

					for (const line of lines) {
						console.debug(line);
					}
				}
			});
		}

		this.scanner = new Scanner(() => this.settings, undefined, () => this.settingsVersion);
		this.scanner.start();
		this.registerEvent(this.app.workspace.on('active-leaf-change', () => { this.scanner?.reobserveIfChanged(); this.scanner?.scheduleScan(0); }));
		this.registerEvent(this.app.workspace.on('layout-change', () => { this.scanner?.reobserveIfChanged(); this.scanner?.scheduleScan(40); }));
		this.registerEvent(this.app.workspace.on('css-change', () => this.scanner?.handleCssChange()));
		// Reading mode: each rendered section gets its own IconLinkRenderChild whose
		// onload/onunload follows the section's DOM lifecycle — icons are cleanly
		// removed and re-applied when core post-processors (callouts, task lists)
		// rebuild the DOM. Recommended pattern per MarkdownPostProcessor docs.
		// Paths outside markdown sections (property panel, embeds) don't get a child;
		// scanner's MutationObserver fallback covers those.
		this.registerMarkdownPostProcessor((el, ctx) => {
			ctx.addChild(new IconLinkRenderChild(el, this.scanner!));
		});
	}

	onunload(): void {
		this.scanner?.stop();
		clearIconCache();
		resetIconMatcherCache();
	}

	async loadSettings(): Promise<void> {
		const loaded = (await this.loadData()) as Record<string, unknown> | null;
		// Migrate language: 'zh' → 'zh-cn', validate against union type
		const loadedLang = loaded?.language as string | undefined;
		let language: ExternalLinksIconSettings['language'];
		if (loadedLang === 'zh') {
			language = 'zh-cn';
		} else if (loadedLang === 'en' || loadedLang === 'auto' || loadedLang === 'zh-cn') {
			language = loadedLang;
		} else {
			language = DEFAULT_SETTINGS.language;
		}
		this.settings = {
			icons: DEFAULT_SETTINGS.icons,
			customIcons: (loaded?.customIcons as Record<string, IconItem>) || {},
			language,
			fancyUrlScheme: typeof loaded?.fancyUrlScheme === 'boolean' ? loaded.fancyUrlScheme : DEFAULT_SETTINGS.fancyUrlScheme,
			fancyWebLink: typeof loaded?.fancyWebLink === 'boolean' ? loaded.fancyWebLink : DEFAULT_SETTINGS.fancyWebLink,
			fancyPropertyLink: typeof loaded?.fancyPropertyLink === 'boolean' ? loaded.fancyPropertyLink : DEFAULT_SETTINGS.fancyPropertyLink,
			fancyObsidianWebLink: typeof loaded?.fancyObsidianWebLink === 'boolean' ? loaded.fancyObsidianWebLink : DEFAULT_SETTINGS.fancyObsidianWebLink,
			fancyObsidianNoteLink: ['none', 'internal', 'external', 'both'].includes(loaded?.fancyObsidianNoteLink as string)
					? loaded?.fancyObsidianNoteLink as ExternalLinksIconSettings['fancyObsidianNoteLink']
					: DEFAULT_SETTINGS.fancyObsidianNoteLink,
			fancyAdvancedUriLink: typeof loaded?.fancyAdvancedUriLink === 'boolean' ? loaded.fancyAdvancedUriLink : DEFAULT_SETTINGS.fancyAdvancedUriLink,
			iconPosition: ['after', 'before'].includes(loaded?.iconPosition as string)
				? loaded?.iconPosition as ExternalLinksIconSettings['iconPosition']
				: DEFAULT_SETTINGS.iconPosition,
			autoRemoveBackground: typeof loaded?.autoRemoveBackground === 'boolean' ? loaded.autoRemoveBackground : DEFAULT_SETTINGS.autoRemoveBackground,
			autoFitIcon: typeof loaded?.autoFitIcon === 'boolean' ? loaded.autoFitIcon : DEFAULT_SETTINGS.autoFitIcon,
		};
		this.validateAndFixSettings();
		this.applyLanguage();
	}

	private validateAndFixSettings(): void {
		// customIcons migration: target string → string[], name/order fallback
		let order = 0;
		const migrated: Record<string, IconItem> = {};
		for (const key in this.settings.customIcons) {
			if (Object.prototype.hasOwnProperty.call(this.settings.customIcons, key)) {
				const icon = this.settings.customIcons[key];
				// Migrate target: string | string[] → string[]
				if (typeof icon.target === 'string') {
					icon.target = icon.target ? [icon.target] : [];
				} else if (!Array.isArray(icon.target)) {
					icon.target = [];
				}
				// Migrate name: fallback to id
				if (typeof icon.name !== 'string' || !icon.name) {
					icon.name = icon.id || key;
				}
				// Migrate order: assign sequential if missing
				if (typeof icon.order !== 'number') {
					icon.order = order++;
				} else {
					order = icon.order + 1;
				}
				if (!icon.linkType) icon.linkType = 'url';
				if (!icon.svgData || !isValidSvgData(icon.svgData)) icon.svgData = this.getDefaultSvgData();
				if (!icon.id) icon.id = key;
				migrated[icon.id] = icon;
			}
		}
		this.settings.customIcons = migrated;
	}

	getDefaultSvgData(): string {
		return '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg>';
	}

	applyLanguage(): void {
		setLanguage(this.settings.language || 'auto');
	}

	/**
	 * 内置图标从 DEFAULT_SETTINGS 动态读取，任何持久化路径都不写入 icons 字段。
	 * 声明式设置 control 保存时会直接调用 saveData()（绕过 saveSettings），
	 * 因此在这里统一拦截剥离，防止 data.json 再次膨胀出冗余的内置图标。
	 */
	async saveData(data: unknown): Promise<void> {
		if (data && typeof data === 'object' && 'icons' in (data as Record<string, unknown>)) {
			const { icons: _, ...rest } = data as Record<string, unknown>;
			await super.saveData(rest);
			return;
		}
		await super.saveData(data);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.scanner?.scheduleScan();
		this.settingsVersion++;
		this.app.workspace.updateOptions();
	}
}
