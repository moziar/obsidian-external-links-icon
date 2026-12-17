# External links icon

![Release](https://img.shields.io/github/v/release/moziar/obsidian-external-links-icon?label=Github%20Release)
![Downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%22external-links-icon%22%5D.downloads&logo=obsidian&label=Downloads&color=%238a5cf5)
![Tototal Downloads](https://img.shields.io/github/downloads/moziar/obsidian-external-links-icon/total?label=Total%20Downloads)
![Latest Release](https://img.shields.io/github/downloads/moziar/obsidian-external-links-icon/latest/total?label=Latest%20Downloads)
![Last Commit](https://img.shields.io/github/last-commit/moziar/obsidian-external-links-icon?label=Last%20Commit)

[ <a href="https://github.com/moziar/obsidian-external-links-icon/blob/master/README.md">English</a> | 简体中文 ]

A simple plugin that automatically adds icons to the external and internal links, designed to work seamlessly in your local environment.

![demo.png](../demo.png)

<details>
	<summary><strong>内置链接</strong></summary>

![links_zh](images/links_zh.png)

### URL Scheme
- GoodLinks
- Zotero
- SnippetsLab
- 思源笔记
- Eagle
- 熊掌记
- Prodrafts
- Things
- Apple 快捷指令
- Advanced-URI
- Craft
- Notion

### 网站
- Github
- 少数派
- 微信公众号
- Medium
- 小宇宙 FM
- 豆瓣
- 哔哩哔哩
- YouTube
- Ollama
- 魇搭社区
- Hugging Face
- OpenRouter
- 硅基流动
- 抖音
- 百度
- flomo
- 维基百科
- Archive.org
- Google 文档
- Google 表格
- Google 幻灯片
- Google Play
- Google Cloud
- Google 地图
- 其他 Google 站点
- 知乎
- 晚点
- 飞书
- Notion
- App Store

### Obsidian
- 网站
  - 官网
  - 帮助文档
  - 论坛
- 笔记链接
  - 双向链接
  - 其他笔记库链接

</details>

## 安装
### 从 Obsidian 社区安装（推荐）
在设置的社区插件标签页中搜索 " External Links Icon"（或点击[这里](https://obsidian.md/plugins?id=external-links-icon)）。

### 手动安装
使用 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 安装本插件。

1. 安装 [BRAT](https://obsidian.md/plugins?id=obsidian42-brat) Obsidian 插件
2. 使用 `BRAT: Plugins: Add a beta plugin for testing` 命令安装新插件
3. 在弹窗中输入 `moziar/obsidian-external-links-icon`
4. 开始使用

## 使用
### 添加图标
在网站/URL Scheme 子页面中，点击 “加号” 按钮来添加图标。

- 仅支持 **SVG** 格式。
- 插件会自动压缩图标以提升性能。
- 默认图标（亮色模式）是必选的，暗色模式图标是可选的。
- 对于网站图标，你可以配置多个匹配的域名。域名支持以下格式：
	- `baidu`
	- `baidu.com`
	- `http://baidu.com`
	- `https://baidu.com`
	- `baike.baidu.com`
	- `baidu.com/about`

![add-icon_zh.png](images/add-icon_zh.png)

### 编辑图标
- 你可以点击图标旁边的下载按钮来下载图标。
- 如果你误将暗色图标上传到亮色区域，`复制到暗色` 按钮（页面中间的向右箭头）将派上用场。
- 如果用不到暗色图标，你可以使用 `移除` 按钮删除它。
- 对于网站图标，你可以给图标添加更多域名，或者删除已有域名。

![edit-icon_zh.png](images/edit-icon_zh.png)

### 排序图标
- 你可以拖动图标来改变它们的顺序。

![reorder_zh.png](images/reorder_zh.png)

### 设置
![setting_zh](images/setting_zh.png)

#### 显示种类
![link-types_zh](images/link-types_zh.png)

- 默认情况下，URL Scheme 和网站图标均已启用。你可以在插件设置中禁用其中任意一项。
- 插件提供了两种不同的 Obsidian 图标，以帮助用户更好地区分 Obsidian 网站链接和笔记链接。
- Obsidian 笔记链接图标默认关闭。你可以启用 _双链_、_外链_，或两者都启用，也可以完全关闭 — 取决于你的工作流。
- 在 `v1.5.0` 及以上版本，你可以在属性中显示图标。

#### 外观
![appearance_zh](images/appearance_zh.png)

- 你可以自定义图标位置（在链接前面或者后面），以确保跟其他插件（例如 Iconize）保持一致。
- 插件会自动移除图标背景、调整图标大小，你可以在设置中关闭这些特性。

## 致谢
灵感来自 [marginnote-companion](https://github.com/aidenlx/marginnote-companion)。
