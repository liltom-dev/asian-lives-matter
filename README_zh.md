<div align="center">

<img src="assets/apple-touch-icon.png" width="96" alt="蜡烛图标">

# 亚裔的命也是命 · Asian Lives Matter

**一个由社区维护、每条都有来源的新闻时间线,记录针对亚裔及亚裔美国人的暴力事件,以及社会各界的回应。**

![Languages](https://img.shields.io/badge/languages-English%20%7C%20%E4%B8%AD%E6%96%87-3a4044)
![Static site](https://img.shields.io/badge/site-static%20HTML-5c6468)
![Code license](https://img.shields.io/badge/code-MIT-b8923a)
![Content license](https://img.shields.io/badge/content-CC%20BY%204.0-b8923a)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-4f6b58)

[English](README.md) | 中文

</div>

---

## 关于

针对亚裔及亚裔美国人的暴力事件见诸报端后,相关报道往往分散在数十家、多种语言的媒体中,很难持续追踪。本项目把这些报道按时间顺序汇集在一起,每条内容都附有来源,并提供中英文两种语言。

第一个案件是**梁杰财(Jie Cai "Jacky" Liang)**:这位42岁的厨师于2026年11月25日在布鲁克林一处地铁月台遭殴打,12月4日离世。

### 功能

- **案件时间线**:支持搜索、按类别筛选,页面底部有可拖动的时间条。
- **中英双语**:每条内容都有中英文版本,可用 `EN | 中文` 开关切换。
- **条条有来源**:每条内容都链接到原始报道。
- **家属募捐链接**:每个案件可单独配置,仅在经媒体报道核实后显示。
- **纯静态网站**:只用 HTML、CSS、JavaScript 和 JSON,无需构建,没有依赖。

## 参与贡献

发现了我们遗漏的报道?把下面这段提示词交给你的 AI 编程 agent(Claude Code、Cursor、Codex 等),并替换其中的链接:

```text
阅读 https://github.com/liltom-dev/asian-lives-matter 中的 AGENTS.md,然后按照其中的说明,把这条新闻加入梁杰财案件的时间线:<文章链接>

用自己的话写中英文标题和摘要,注明来源,遵守编辑规则,运行 `node scripts/validate.mjs`,然后向 main 分支提交 pull request。
```

每个 pull request 都会依次经过:自动数据检查、AI 按编辑规则审查、维护者批准。不会自动合并。

没有 agent?可以[通过表单提交链接](../../issues/new?template=news-submission.yml),或自己编辑 `data/<案件>.json`。数据格式见 [AGENTS.md](AGENTS.md),详细说明见 [CONTRIBUTING.md](CONTRIBUTING.md)。

### 编辑规则

- 每条内容都需要已发表的来源:新闻报道或官方声明。
- 摘要必须用自己的话写。
- 法院判定前,指控只写成指控。
- 绝不公开未成年嫌疑人的姓名,不发布私人住址或血腥视频。
- 保持中立,来源说法不一时如实注明。

## 本地运行

页面通过 `fetch` 读取 JSON 数据,所以需要用本地服务器打开,不能直接双击 HTML 文件:

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
node scripts/validate.mjs   # 检查数据
```

## 项目结构

```
index.html                  案件页:案件切换栏、统计卡片、时间线、底部时间条(index.html?case=<案件名>)
contribute.html             参与贡献(agent 提示词、编辑规则、审查流程)
about.html                  关于与纠错
data/cases.json             案件列表、标题区文字、默认案件、家属募捐
data/<案件>.json            单个案件的时间线条目和阶段   ← 大部分贡献改这里
assets/                     CSS、JavaScript、图标
scripts/validate.mjs        数据检查(每个 pull request 都会运行)
AGENTS.md                   给贡献和审查 agent 的说明
```

## 部署

网站地址:**https://asianlivesmatter.news**(由 GitHub Pages 托管,无需构建)。自定义域名由 `CNAME` 文件设置。如需部署自己的副本:进入 **Settings → Pages → Deploy from a branch**,选择 `main` 和 `/ (root)`。

## 许可

代码:MIT。时间线摘要:CC BY 4.0。所链接的文章版权归原出版方所有。
