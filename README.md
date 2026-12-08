# stargazers-log

> 我星标过的 GitHub 仓库日志 —— 自动同步、可搜索、可筛选。

[![Sync Starred Repositories](https://github.com/Litien-dai/stargazers-log/actions/workflows/sync-stargazers.yml/badge.svg)](https://github.com/Litien-dai/stargazers-log/actions/workflows/sync-stargazers.yml)

## ✨ 功能

- 📊 **自动同步**：GitHub Actions 每天拉取 starred 列表，生成 `data/starred.json` 并部署到 Pages
- 🔍 **实时搜索**：按仓库名、描述、话题过滤
- 🏷️ **语言筛选**：按编程语言分类，带语言色标
- 🔀 **排序**：最近更新 / 最多 Stars / 名称
- 📱 **响应式**：适配桌面与移动端，支持浅色/深色模式
- 🛡️ **双数据源**：优先读静态 JSON，失败时自动回退到 GitHub API

## 🚀 本地预览

```bash
# 任意静态服务器即可，例如 Python
cd stargazers-log
python -m http.server 8000
# 打开 http://localhost:8000
```

> 直接双击 `index.html` 也可运行；此时静态 JSON 会被浏览器拦截，页面自动回退到 GitHub API。

## ⚙️ 启用自动同步与 Pages

1. 进入仓库 **Settings → Pages**
2. **Build and deployment → Source** 选择 **GitHub Actions**
3. 进入 **Actions** 页签，找到 `Sync Starred Repositories`，点击 **Run workflow** 手动触发一次
4. 之后每天 UTC 03:17（北京时间 11:17）自动同步

工作流需要 `contents: write`、`pages: write`、`id-token: write` 权限（仓库默认 GITHUB_TOKEN 即可，无需额外配置）。

## 📁 结构

```
.
├── index.html                          # 页面骨架
├── assets/
│   ├── style.css                       # 样式（响应式 + 深浅色）
│   └── app.js                          # 数据加载、搜索、筛选、渲染
├── data/
│   └── starred.json                    # 同步数据（Actions 覆盖）
└── .github/workflows/sync-stargazers.yml  # 定时同步 + Pages 部署
```

## 📄 License

[MIT](LICENSE)
