# External links icon

![Release](https://img.shields.io/github/v/release/moziar/obsidian-external-links-icon?label=Github%20Release)
![Downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%22external-links-icon%22%5D.downloads&logo=obsidian&label=Downloads&color=%238a5cf5)
![Tototal Downloads](https://img.shields.io/github/downloads/moziar/obsidian-external-links-icon/total?label=Total%20Downloads)
![Latest Release](https://img.shields.io/github/downloads/moziar/obsidian-external-links-icon/latest/total?label=Latest%20Downloads)
![Last Commit](https://img.shields.io/github/last-commit/moziar/obsidian-external-links-icon?label=Last%20Commit)

[ English | <a href="https://github.com/moziar/obsidian-external-links-icon/blob/master/docs/README_zh.md">简体中文</a > ]

A simple plugin that automatically adds icons to the external and internal links, designed to work seamlessly in your local environment.

![demo.png](demo.png)

<details>
	<summary><strong>Built-in links</strong></summary>

![links](docs/images/links.png)

### URL Scheme
- GoodLinks
- Zotero
- SnippetsLab
- SiYuan Note
- Eagle
- Bear
- Prodrafts
- Things
- Apple Shortcuts
- Advanced-URI
- Craft
- Notion

### WebSite
- Github
- 少数派 / SSPai
- 微信公众号
- Medium
- 小宇宙 FM
- 豆瓣 / Douban
- 哔哩哔哩 / BiliBili
- YouTube
- Ollama
- ModelScope
- Hugging Face
- OpenRouter
- SiliconFlow
- 抖音 / TikTok
- Baidu
- flomo
- Wikipedia
- Archive.org
- Google Docs
- Google Sheets
- Google Slides
- Google Play
- Google Cloud
- Google Maps
- Other Google site
- 知乎 / zhihu
- 晚点 / latepost
- 飞书 / Lark
- Notion
- App Store

### Obsidian
- Website
  - official site
  - help doc
  - forum
- Note Link
  - internal link
  - external vault link

</details>

## Installation
### From Obsidian Community (Recommended)
Open the Community Plugins tab in the settings and search for "External Links Icon" (or click [here](https://obsidian.md/plugins?id=external-links-icon)).

### Manual Installation
Use the [BRAT](https://github.com/TfTHacker/obsidian42-brat) to install this plugin.

1. Install [BRAT](https://obsidian.md/plugins?id=obsidian42-brat) Obsidian plugin
2. Use `BRAT: Plugins: Add a beta plugin for testing` command to install a new plugin
3. Enter `moziar/obsidian-external-links-icon` on the popup window
4. Enjoy

## Usage
### Add Icons
On Website / URL scheme sub-page, click the "plus" button to add a new icon.

- Only **SVG** format is supported.
- The plugin will auto compress icons to improve performance.
- The default icon (light mode) is required, while the dark mode icon is optional.
- For web icon, you can set multiple target for each icon. Domain supports the following format: 
  - `baidu`
  - `baidu.com`
  - `http://baidu.com`
  - `https://baidu.com`
  - `baike.baidu.com`
  - `baidu.com/about`

![add-icon.png](docs/images/add-icon.png)

### Edit Icons
- You can download the icon via the download button besides it.
- `Copy to dark` (right arrow in the middle) is a useful button if you upload the dark mode icon to the light one. 
- You can remove the dark mode icon if you don't need it. 
- For website icon, you can add more target domains for each icon, or remove the existing ones.
- To override the default icon, click the Add button and ensure your icon uses the same domain/URL scheme.
- You can rename the icon, but the name must be unique.

![edit-icon.png](docs/images/edit-icon.png)

### Reorder Icons
- You can drag and drop the icons to reorder them.
- Items higher in the list have higher priority.

![reorder](docs/images/reorder.png)

### Setting
![setting](docs/images/setting.png)

#### Link types
- By default, both URL Scheme and WebSite icon are enabled. You could disable any of them in the plugin setting.
- There are two different Obsidian icons to help users better distinguish between Obsidian web links and note links.
- Obsidian Note Link icon is disabled by default. You can enable either _internal link_, _external link_, or both, or disable them entirely — it all depends on your workflow. 
- On `v1.5.0` or further, you can display the icon on property.

![link-types](docs/images/link-types.png)

#### Appearance
- You can customize the icon position (before or after the link), ensuring consistency with other plugins like Iconize. 
- The plugin will automatically remove icon background and adjust the icon size, you can turn this off on setting.

![appearance](docs/images/appearance.png)

## Credit
Inspire by [marginnote-companion](https://github.com/aidenlx/marginnote-companion).
