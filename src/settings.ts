import { ConfirmationModal, PluginSettingTab, Setting, App, Notice } from 'obsidian';
import type { SettingDefinitionItem, SettingGroupItem } from 'obsidian';
import type ExternalLinksIcon from './main';
import type { IconItem, LinkType, ExternalLinksIconSettings } from './types';
import { ICON_CATEGORIES, DEFAULT_SETTINGS } from './constants';
import { t } from './lang/helper';
import { preferDarkThemeFromDocument, prepareSvgForSettings, getSvgSourceForTheme } from './svg';
import { clearIconCache } from './utils';
import { EditIconModal, NewIconModal, BuiltinIconsModal } from './ui';

function getIconDisplayName(icon: IconItem): string {
	const isBuiltin = Boolean((DEFAULT_SETTINGS.icons || {})[icon.id]);
	if (isBuiltin) {
		const key = `icon-name.${icon.id}` as keyof typeof import('./lang/locale/en').default;
		return t(key);
	}
	// return icon id if icon name did not provide
	return icon.name ?? icon.id;
}

function setIconImgDataset(img: HTMLImageElement, icon: IconItem, isBuiltin: boolean): void {
	img.dataset.iconId = icon.id;
	img.dataset.iconLinkType = icon.linkType;
	img.dataset.builtin = String(isBuiltin);
}

function renderIconImage(
	container: HTMLElement,
	icon: IconItem,
	isBuiltin: boolean
): void {
	const hasDual = !!(icon.svgData && icon.themeDarkSvgData);
	try {
		if (hasDual) {
			const lightPrepared = prepareSvgForSettings(icon.svgData || '', container);
			const darkPrepared = prepareSvgForSettings(icon.themeDarkSvgData || '', container);

			const imgLight = createEl('img');
			setIconImgDataset(imgLight, icon, isBuiltin);
			imgLight.dataset.iconVariant = 'light';
			imgLight.dataset.dualVariant = 'true';
			imgLight.src = `data:image/svg+xml;utf8,${encodeURIComponent(lightPrepared)}`;
			imgLight.alt = getIconDisplayName(icon);

			const imgDark = createEl('img');
			setIconImgDataset(imgDark, icon, isBuiltin);
			imgDark.dataset.iconVariant = 'dark';
			imgDark.dataset.dualVariant = 'true';
			imgDark.src = `data:image/svg+xml;utf8,${encodeURIComponent(darkPrepared)}`;
			imgDark.alt = getIconDisplayName(icon);

			container.appendChild(imgLight);
			container.appendChild(imgDark);
		} else {
			const preferDark = preferDarkThemeFromDocument();
			const svgSource = getSvgSourceForTheme(icon, preferDark);
			const prepared = prepareSvgForSettings(svgSource, container);
			const img = createEl('img');
			setIconImgDataset(img, icon, isBuiltin);
			img.src = `data:image/svg+xml;utf8,${encodeURIComponent(prepared)}`;
			img.alt = getIconDisplayName(icon);
			container.appendChild(img);
		}
	} catch (e) {
		console.warn('Failed to render icon preview', e);
		container.textContent = '🔗';
	}
}

export class ExternalLinksIconSettingTab extends PluginSettingTab {
	icon: string = 'external-link';
	plugin: ExternalLinksIcon;

	private themeMediaQuery: MediaQueryList | null = null;
	private mqHandler: EventListener | null = null;
	private bodyObserver: MutationObserver | null = null;
	private themeChangeDebounce: number = 0;

	constructor(app: App, plugin: ExternalLinksIcon) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				type: 'group',
				items: [
					{
						name: t('Language'),
						desc: t('Setting page language'),
						render: (setting) => {
							setting.addDropdown(dropdown => {
								dropdown
									.addOption('auto', t('Adapt to Obsidian setting (Auto)'))
									.addOption('en', t('English'))
									.addOption('zh-cn', t('Chinese (Simplified)'))
									.setValue(this.plugin.settings.language || 'auto')
									.onChange(async (value) => {
										this.plugin.settings.language = value as ExternalLinksIconSettings['language'];
										await this.plugin.saveSettings();
										this.plugin.applyLanguage();
										this.update();
									});
							});
							this.ensureThemeListeners();
							try { this.updatePreviewIcons(preferDarkThemeFromDocument()); } catch { /* ignore */ }
							return () => this.disconnectThemeListeners();
						},
					},
					{
						type: 'page',
						name: t('Link types'),
						desc: t('Choose which link types get icons.'),
						items: [
							{ name: t('Fancy url scheme'), desc: t('Enable icons for url schemes.'), control: { type: 'toggle', key: 'fancyUrlScheme' } },
							{ name: t('Fancy web link'), desc: t('Enable icons for web page links.'), control: { type: 'toggle', key: 'fancyWebLink' } },
							{ name: t('Fancy obsidian web link'), desc: t('Enable icons for Obsidian website links. Turn this off if you find the icons confusing with Fancy obsidian note link.'), control: { type: 'toggle', key: 'fancyObsidianWebLink' } },
							{
								name: t('Fancy obsidian note link'),
								desc: t('Enable internal links or external vault links icon. Only note files are matched.'),
								control: {
									type: 'dropdown',
									key: 'fancyObsidianNoteLink',
									defaultValue: 'none',
									options: {
										none: t('None'),
										internal: t('Internal'),
										external: t('External'),
										both: t('Both'),
									},
								},
							},
							{ name: t('Fancy advanced uri link'), desc: t('Enable icons for advanced uri links.'), control: { type: 'toggle', key: 'fancyAdvancedUriLink' } },
							{ name: t('Fancy property link'), desc: t('Enable icons for links in properties. Icons follow the other link settings.'), control: { type: 'toggle', key: 'fancyPropertyLink' } },
						],
					},
					{
						type: 'page',
						name: t('Appearance'),
						desc: t('Icon position and image processing.'),
						items: [
							{
								name: t('Icon position'),
								desc: t('Choose whether the icon appears before or after the link text.'),
								control: {
									type: 'dropdown',
									key: 'iconPosition',
									defaultValue: 'after',
									options: {
										before: t('Before link'),
										after: t('After link'),
									},
								},
							},
							{
								name: t('Auto-remove icon background'),
								desc: t('Automatically detect and remove solid background color from uploaded SVG icons.'),
								control: { type: 'toggle', key: 'autoRemoveBackground' },
							},
							{
								name: t('Auto-adjust icon size'),
								desc: t('Automatically resize SVG viewBox to fit the icon content.'),
								control: { type: 'toggle', key: 'autoFitIcon' },
							},
						],
					},
				],
			},
			{
				type: 'group',
				heading: t('Icon management'),
				items: [
					{
						type: 'page',
						name: t('Website'),
						desc: t('Manage built-in and custom website icons.'),
						items: [
							{
								name: t('Built-in icons'),
								desc: t('View the website icons shipped with the plugin.'),
								action: () => this.openBuiltinIconsModal('WEB', 'website-item'),
							},
							{
								type: 'list',
								emptyState: t('No custom website icons yet.'),
								addItem: {
									name: t('Add website'),
									action: () => {
										const modal = new NewIconModal(this.app, (data) => this.addIconWithData(data), 'url', this.plugin.settings.autoRemoveBackground, this.plugin.settings.autoFitIcon, (name) => Object.values(this.plugin.settings.customIcons ?? {}).some(ic => ic.name === name));
										modal.open();
									},
								},
								onReorder: (oldIndex, newIndex) => {
									void this.reorderIcons('url', oldIndex, newIndex)
										.catch(err => {
										console.error('Failed to reorder website icons:', err);
										new Notice(t('Reorder failed'));
									});
								},
								onDelete: (index) => {
									this.confirmDelete('url', index);
								},
								items: this.getSortedCustomIcons('url').map((icon): SettingGroupItem => ({
									name: getIconDisplayName(icon),
									searchable: false,
									render: (setting) => {
										setting.setClass('icon-setting-item');
										setting.nameEl.empty();
										this.addIconPreview(setting, icon);
										this.addEditButton(setting, icon);
									},
								})),
							},
						],
					},
					{
						type: 'page',
						name: t('URL scheme'),
						desc: t('Manage built-in and custom URL scheme icons.'),
						items: [
							{
								name: t('Built-in icons'),
								desc: t('View the URL scheme icons shipped with the plugin.'),
								action: () => this.openBuiltinIconsModal('URL_SCHEME', 'scheme-item'),
							},
							{
								type: 'list',
								emptyState: t('No custom URL scheme icons yet.'),
								addItem: {
									name: t('Add URL scheme'),
									action: () => {
										const modal = new NewIconModal(this.app, (data) => this.addIconWithData(data), 'scheme', this.plugin.settings.autoRemoveBackground, this.plugin.settings.autoFitIcon, (name) => Object.values(this.plugin.settings.customIcons ?? {}).some(ic => ic.name === name));
										modal.open();
									},
								},
								onReorder: (oldIndex, newIndex) => {
									void this.reorderIcons('scheme', oldIndex, newIndex)
										.catch(err => {
										console.error('Failed to reorder URL scheme icons:', err);
										new Notice(t('Reorder failed'));
									});
								},
								onDelete: (index) => {
									this.confirmDelete('scheme', index);
								},
								items: this.getSortedCustomIcons('scheme').map((icon): SettingGroupItem => ({
									name: getIconDisplayName(icon),
									searchable: false,
									render: (setting) => {
										setting.setClass('icon-setting-item');
										setting.nameEl.empty();
										this.addIconPreview(setting, icon);
										this.addEditButton(setting, icon);
									},
								})),
							},
						],
					},
				],
			},
		];
	}

	private openBuiltinIconsModal(categoryKey: keyof typeof ICON_CATEGORIES, itemCls: string): void {
		new BuiltinIconsModal(this.app, t('Built-in icons'), (container) => {
			const row = container.createDiv({ cls: 'builtin-row' });
			(ICON_CATEGORIES[categoryKey] || []).forEach((key: string) => {
				const icon = (DEFAULT_SETTINGS.icons || {})[key] || (this.plugin.settings.icons || {})[key];
				if (icon) {
					const box = row.createDiv({ cls: itemCls });
					const iconEl = box.createDiv({ cls: 'item-icon' });
					renderIconImage(iconEl, icon, true);
					box.createSpan({ text: getIconDisplayName(icon) });
				}
			});
		}).open();
	}

	private async addIconWithData(data: { linkType: LinkType; name: string; target: string[]; svgData?: string; themeDarkSvgData?: string }) {
		const { linkType, name, target, svgData, themeDarkSvgData } = data;
		const id = crypto.randomUUID?.() ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
		const customIcons: Record<string, IconItem> = this.plugin.settings.customIcons || {};
		const duplicate = Object.values(customIcons).some(ic => ic.name === name);
		if (duplicate) {
			new Notice(t('Icon name already exists'));
			return;
		}

		let normalized: string[];
		if (linkType === 'url') {
			normalized = target.map(t => t.trim().replace(/^https?:\/\//i, '').replace(/\/$/, ''));
		} else {
			normalized = [target[0]?.trim() || ''];
		}

		const maxOrder = Object.values(customIcons).reduce((max, ic: IconItem) => Math.max(max, ic.order ?? -1), -1);

		const newIcon: IconItem = {
			id,
			name,
			svgData: (svgData && svgData.trim().length > 0) ? svgData : this.plugin.getDefaultSvgData(),
			order: maxOrder + 1,
			linkType,
			target: normalized
		};

		if (themeDarkSvgData && themeDarkSvgData.trim().length > 0) {
			newIcon.themeDarkSvgData = themeDarkSvgData;
		}

		customIcons[id] = newIcon;

		this.plugin.settings.customIcons = customIcons;
		await this.plugin.saveSettings();
		this.update();
	}

	private ensureThemeListeners(): void {
		this.disconnectThemeListeners();

		try {
			this.themeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
			const mq = this.themeMediaQuery;
			this.mqHandler = () => this.scheduleThemeRefresh();
			if (mq.addEventListener) mq.addEventListener('change', this.mqHandler);
		} catch {
				// ignore
			}

		try {
			this.bodyObserver = new MutationObserver((mutations) => {
				for (const m of mutations) {
					if (m.type === 'attributes' && m.attributeName === 'class') {
						this.scheduleThemeRefresh();
						break;
					}
				}
			});
			const doc = this.containerEl.ownerDocument;
			if (doc?.body) this.bodyObserver.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
		} catch {
			// ignore
		}
	}

	private scheduleThemeRefresh(): void {
		if (this.themeChangeDebounce) {
			window.clearTimeout(this.themeChangeDebounce);
		}
		this.themeChangeDebounce = window.setTimeout(() => {
			this.themeChangeDebounce = 0;
			try {
				const preferDark = preferDarkThemeFromDocument();
				this.updatePreviewIcons(preferDark);
			} catch { /* ignore */ }
		}, 100);
	}

	private disconnectThemeListeners(): void {
		if (this.themeMediaQuery) {
			try {
				const mq = this.themeMediaQuery;
				if (this.mqHandler) {
					if (mq.removeEventListener) mq.removeEventListener('change', this.mqHandler);
				}
			} catch { /* ignore */ }
			this.themeMediaQuery = null;
			this.mqHandler = null;
		}
		if (this.bodyObserver) {
			try { this.bodyObserver.disconnect(); } catch { /* ignore */ }
			this.bodyObserver = null;
		}
		if (this.themeChangeDebounce) {
			window.clearTimeout(this.themeChangeDebounce);
			this.themeChangeDebounce = 0;
		}
	}

	private updatePreviewIcons(preferDark?: boolean): void {
		try {
			if (typeof preferDark === 'undefined') preferDark = preferDarkThemeFromDocument();
			const imgs = Array.from(this.containerEl.querySelectorAll<HTMLImageElement>('img[data-icon-id]'));
			imgs.forEach(img => {
				if (img.dataset.dualVariant === 'true') return;
				const id = img.dataset.iconId || '';
				const isBuiltin = img.dataset.builtin === 'true';
				let icon: IconItem | undefined;
				if (isBuiltin) icon = (DEFAULT_SETTINGS.icons || {})[id];
				if (!icon) icon = (this.plugin.settings.customIcons || {})[id];
				if (!icon) icon = (DEFAULT_SETTINGS.icons || {})[id];
				if (!icon) return;
				let svgSource = '';
				if (preferDark) svgSource = icon.themeDarkSvgData || icon.svgData || '';
				else svgSource = icon.svgData || icon.themeDarkSvgData || '';
				if (!svgSource) return;
				const container = img.parentElement || img;
				const prepared = prepareSvgForSettings(svgSource, container);
				img.src = `data:image/svg+xml;utf8,${encodeURIComponent(prepared)}`;
			});
		} catch {
			// ignore errors while updating previews
		}
	}

	private getCustomIconList(): IconItem[] {
		const map: Record<string, IconItem> = this.plugin.settings.customIcons || {};
		return Object.values(map);
	}

	private getSortedCustomIcons(linkType?: LinkType): IconItem[] {
		return this.getCustomIconList()
			.filter(ic => !linkType || ic.linkType === linkType)
			.sort((a, b) => (a.order || 0) - (b.order || 0));
	}

	private addIconPreview(settingItem: Setting, icon: IconItem): void {
		const previewContainer = settingItem.nameEl.createDiv({ cls: 'svg-preview-container' });

		const previewIcon = previewContainer.createDiv({ cls: 'external-links-icon-preview-div small' });

		// Custom icons outrank builtin icons (override semantics): the list
		// preview must show the custom svg, the same icon the editor displays.
		renderIconImage(previewIcon, icon, false);

		previewContainer.createSpan({ text: getIconDisplayName(icon) });
	}

	private addEditButton(settingItem: Setting, icon: IconItem): void {
		settingItem.addButton(button => {
			button.setIcon('lucide-pencil')
				.setTooltip(t('Edit icon'))
				.onClick(() => {
					const modal = new EditIconModal(this.app, icon, async (data) => {
					if (data.name !== undefined) {
						icon.name = data.name;
					}
					if (data.svgData) {
						icon.svgData = data.svgData;
					}
					if (data.themeDarkSvgData === null) {
						delete icon.themeDarkSvgData;
					} else if (data.themeDarkSvgData) {
						icon.themeDarkSvgData = data.themeDarkSvgData;
					}
					if (data.target !== undefined) {
						icon.target = data.target;
					}
					await this.plugin.saveSettings();
					this.update();
				}, this.plugin.settings.autoRemoveBackground, this.plugin.settings.autoFitIcon,
				(name) => Object.values(this.plugin.settings.customIcons ?? {}).some(ic => ic.name === name && ic.id !== icon.id));
					modal.open();
				});
		});
	}

	private confirmDelete(linkType: LinkType, index: number): void {
		const icon = this.getSortedCustomIcons(linkType)[index];
		if (!icon) return;
		new ConfirmationModal(this.app)
			.setTitle(t('Delete icon'))
			.setContent(`${t('Are you sure you want to delete')} "${getIconDisplayName(icon)}"?`)
			.addButton(btn => btn
				.setButtonText(t('Delete'))
				.setDestructive()
				.setCta()
				// keep the handler non-async: a Promise return value is truthy
				// and would prevent the modal from auto-closing
				.onClick(() => {
					void this.deleteIconByIndex(linkType, index)
						.catch(err => {
							console.error('Failed to delete icon:', err);
							new Notice(t('Delete failed'));
						});
				}))
			.addCancelButton(t('Cancel'))
			.open();
	}

	private async deleteIconByIndex(linkType: LinkType, index: number): Promise<void> {
		const icon = this.getSortedCustomIcons(linkType)[index];
		if (!icon) return;
		delete this.plugin.settings.customIcons[icon.id];
		clearIconCache(icon.id);
		await this.plugin.saveSettings();
		this.update();
	}

	private async reorderIcons(linkType: LinkType, oldIndex: number, newIndex: number): Promise<void> {
		if (oldIndex === newIndex) return;
		const group = this.getSortedCustomIcons(linkType);
		if (!group[oldIndex] || !group[newIndex]) return;

		const arr = group.slice();
		const [moved] = arr.splice(oldIndex, 1);
		arr.splice(newIndex, 0, moved);

		arr.forEach((it, idx) => { it.order = idx; });

		const newMap: Record<string, IconItem> = {};
		this.getCustomIconList().forEach(it => {
			if (it.linkType !== linkType) {
				newMap[it.id] = it;
			}
		});
		arr.forEach(it => { newMap[it.id] = it; });

		this.plugin.settings.customIcons = newMap;
		await this.plugin.saveSettings();
		// The declarative list renders from definitions captured at the last
		// update(): without this, re-entering the sub-page shows the pre-drag
		// order even though the new order is already persisted.
		this.update();
	}
}
