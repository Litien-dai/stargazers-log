# GitHub Actions 工作流配置

GitHub API 不允许直接创建 `.github/workflows/` 路径，请手动创建：

1. 在仓库根目录新建文件夹 `.github`，在其中新建 `workflows` 文件夹
2. 在 `workflows` 中新建文件 `sync-stargazers.yml`
3. 复制下面全部内容粘贴进去并提交

```yaml
name: Sync Starred Repositories

on:
  schedule:
    - cron: '17 3 * * *'   # 每天 UTC 03:17（北京时间 11:17）
  workflow_dispatch:      # 支持手动触发

permissions:
  contents: write
  pages: write
  id-token: write

concurrency:
  group: sync-stargazers
  cancel-in-progress: false

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Fetch starred repositories via GitHub API
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          OWNER: ${{ github.repository_owner }}
        run: |
          set -euo pipefail
          gh api --paginate \
            -H "Accept: application/vnd.github+json" \
            "user/starred?per_page=100&sort=updated" \
            --jq '[.[] | {
              name: .name,
              full_name: .full_name,
              html_url: .html_url,
              description: .description,
              language: .language,
              stargazers_count: .stargazers_count,
              forks_count: .forks_count,
              topics: .topics,
              updated_at: .updated_at
            }]' > /tmp/repos.jsonl
          jq -s -c 'add // []' /tmp/repos.jsonl > /tmp/repos.json

      - name: Generate data/starred.json
        run: |
          set -euo pipefail
          mkdir -p data
          SYNCED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
          jq -n --slurpfile repos /tmp/repos.json --arg synced "$SYNCED_AT" \
            '{synced_at: $synced, count: ($repos[0] | length), repositories: $repos[0]}' \
            > data/starred.json
          echo "生成 $(jq '.count' data/starred.json) 条记录"

      - name: Commit updated data
        run: |
          set -euo pipefail
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add data/starred.json
          if git diff --cached --quiet; then
            echo "数据无变化，跳过提交"
          else
            git commit -m "chore: sync starred repositories [skip ci]"
            git push
          fi

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: .

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4

```

提交后到 Actions 页签手动 Run workflow 一次，之后每天自动同步。
